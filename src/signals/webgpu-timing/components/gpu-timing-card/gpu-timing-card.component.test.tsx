import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { GpuTimingCard } from "@/signals/webgpu-timing/components/gpu-timing-card/gpu-timing-card.component";
import { type FakeGpuOptions, fakeGpu } from "@/signals/webgpu-timing/fixtures/fake-gpu.fixtures";
import { renderWithProviders } from "@/test/render.utils";

/** Gives the jsdom `navigator` a fake WebGPU; returns the fake. */
function installGpu(options: FakeGpuOptions = {}) {
  const fake = fakeGpu(options);
  Object.defineProperty(navigator, "gpu", { value: fake.gpu, configurable: true });
  return fake;
}

afterEach(() => {
  Reflect.deleteProperty(navigator, "gpu");
});

/** A store whose reading has finished, so the test may run. */
function readStore() {
  const store = createFingerprintStore([]);
  store.getState().finishReading({ results: [], fingerprintId: null, serverInfo: null });
  return store;
}

const RUN = { name: "Run GPU test" };

describe("GpuTimingCard", () => {
  it("explains the experiment and runs nothing before the click", () => {
    const fake = installGpu();
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore() });

    const section = screen.getByRole("region", {
      name: "Experimental: how your graphics chip keeps time",
    });
    expect(section).toHaveTextContent("Experimental");
    expect(section).toHaveTextContent("at 8 levels of contention, 2 times, for at most 2 seconds");
    expect(section).toHaveTextContent("not part of your ID or your bits");
    expect(screen.getByRole("button", RUN)).toBeEnabled();
    expect(fake.dispatches()).toBe(0);
  });

  it("runs the test on click and shows the signatures, likeness and adapter", async () => {
    installGpu();
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore() });

    await userEvent.click(screen.getByRole("button", RUN));

    expect(await screen.findByText(/^Run 1: signature [0-9a-f]{12}$/)).toBeInTheDocument();
    expect(screen.getByText(/^Run 2: signature [0-9a-f]{12}$/)).toBeInTheDocument();
    expect(screen.getByText(/The runs are \d+ % alike\./)).toBeInTheDocument();
    expect(screen.getByText("Graphics adapter: apple metal-3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Run the GPU test again" })).toBeEnabled();
  });

  it("is disabled and says so while the test runs", async () => {
    installGpu({ hang: true });
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore() });

    await userEvent.click(screen.getByRole("button", RUN));

    const button = await screen.findByRole("button", { name: "Testing your graphics chip…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("cannot run, and says why, without WebGPU", () => {
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore() });

    expect(screen.getByRole("button", RUN)).toBeDisabled();
    expect(screen.getByText(/offers no WebGPU here/)).toBeInTheDocument();
  });

  it("waits until the browser has been read", () => {
    installGpu();
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: createFingerprintStore([]) });

    expect(screen.getByRole("button", RUN)).toBeDisabled();
    expect(screen.getByText(/available once your browser has been read/)).toBeInTheDocument();
  });

  it.each([
    [{ adapter: "none" as const }, "No WebGPU adapter is available in this browser."],
    [{ adapter: "throws" as const }, "Your browser refused access to the graphics chip."],
    [{ loseOnDispatch: 2 }, "The graphics chip stopped the test. Try again."],
  ])("explains a test that did not finish (%j)", async (options, message) => {
    installGpu(options);
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore() });

    await userEvent.click(screen.getByRole("button", RUN));

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("shows a software renderer and a hidden adapter as such", async () => {
    installGpu({ fallback: true, info: {} });
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore() });

    await userEvent.click(screen.getByRole("button", RUN));

    expect(await screen.findByText(/hidden by your browser/)).toBeInTheDocument();
    expect(screen.getByText(/draws in software/)).toBeInTheDocument();
  });

  it("is translated", () => {
    installGpu();
    renderWithProviders(<GpuTimingCard />, { fingerprintStore: readStore(), language: "de" });

    expect(screen.getByRole("button", { name: "GPU-Test starten" })).toBeInTheDocument();
    expect(screen.getByText("Wie Browser es begrenzen")).toBeInTheDocument();
  });
});
