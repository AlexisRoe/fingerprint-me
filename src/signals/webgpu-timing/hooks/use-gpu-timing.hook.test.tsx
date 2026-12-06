import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { fakeGpu } from "@/signals/webgpu-timing/fixtures/fake-gpu.fixtures";
import { useGpuTiming } from "@/signals/webgpu-timing/hooks/use-gpu-timing.hook";
import type { GpuLike } from "@/signals/webgpu-timing/types/gpu-timing.types";
import { createTestProviders } from "@/test/render.utils";

afterEach(() => {
  vi.restoreAllMocks();
});

/** Renders the hook with `gpu` over a store whose reading has finished (or not yet). */
function renderGpuTiming(gpu: GpuLike | undefined, read = true) {
  const fingerprintStore = createFingerprintStore([]);
  if (read) {
    fingerprintStore
      .getState()
      .finishReading({ results: [], fingerprintId: null, serverInfo: null });
  }
  const { wrapper } = createTestProviders({ fingerprintStore });
  return { ...renderHook(() => useGpuTiming(gpu), { wrapper }), fingerprintStore };
}

/** Starts the test without awaiting it and waits until it runs. */
async function startRunning(result: { current: ReturnType<typeof useGpuTiming> }) {
  act(() => {
    void result.current.run();
  });
  await waitFor(() => expect(result.current.running).toBe(true));
}

describe("useGpuTiming", () => {
  it("runs nothing until asked, then keeps the result", async () => {
    const fake = fakeGpu();
    const { result } = renderGpuTiming(fake.gpu);

    expect(result.current).toMatchObject({ available: true, canRun: true, result: null });
    expect(fake.dispatches()).toBe(0);

    await act(() => result.current.run());

    expect(result.current.result).toMatchObject({ status: "ok" });
    expect(result.current.summary).toMatchObject({ adapter: "apple metal-3", software: false });
    expect(result.current.running).toBe(false);
    expect(fake.dispatches()).toBeGreaterThan(0);
  });

  it("cannot run without WebGPU", async () => {
    const { result } = renderGpuTiming(undefined);

    expect(result.current).toMatchObject({ available: false, canRun: false });
    await act(() => result.current.run());
    expect(result.current.result).toBeNull();
  });

  it("waits until the browser has been read", async () => {
    const fake = fakeGpu();
    const { result } = renderGpuTiming(fake.gpu, false);

    expect(result.current).toMatchObject({ readingDone: false, canRun: false });
    await act(() => result.current.run());
    expect(fake.dispatches()).toBe(0);
  });

  it("cannot start a second test while one runs", async () => {
    const fake = fakeGpu({ hang: true });
    const { result } = renderGpuTiming(fake.gpu);

    await startRunning(result);
    const dispatched = fake.dispatches();
    await act(() => result.current.run());

    expect(result.current.canRun).toBe(false);
    expect(fake.dispatches()).toBe(dispatched);
  });

  it.each([
    ["the page is left", () => globalThis.dispatchEvent(new Event("pagehide"))],
    [
      "the page is hidden",
      () => {
        vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
        document.dispatchEvent(new Event("visibilitychange"));
      },
    ],
  ])("stops a running test when %s", async (_case, leave) => {
    const { result } = renderGpuTiming(fakeGpu({ hang: true }).gpu);
    await startRunning(result);

    act(leave);

    await waitFor(() => expect(result.current.result).toEqual({ status: "cancelled" }));
    expect(result.current.running).toBe(false);
  });

  it("stops a running test on unmount", async () => {
    const { result, unmount, fingerprintStore } = renderGpuTiming(fakeGpu({ hang: true }).gpu);
    await startRunning(result);
    const state = fingerprintStore.getState().gpuTiming;

    unmount();

    expect(state.phase === "running" && state.controller.signal.aborted).toBe(true);
  });
});
