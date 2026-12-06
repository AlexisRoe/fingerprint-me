import { describe, expect, it } from "vitest";
import {
  collectWebGpu,
  type GpuAdapterLike,
} from "@/signals/webgpu/services/webgpu-signal.service";

const APPLE: GpuAdapterLike = {
  info: { vendor: "apple", architecture: "metal-3", device: "", description: "" },
  features: new Set(["texture-compression-astc", "shader-f16"]),
  limits: { maxTextureDimension2D: 16384, maxBindGroups: 4 },
  isFallbackAdapter: false,
};

/** A navigator whose WebGPU returns `adapter`. */
const withAdapter = (adapter: GpuAdapterLike | null) => ({
  navigator: { gpu: { requestAdapter: async () => adapter } },
});

describe("collectWebGpu", () => {
  it("describes the adapter, its features and limits", async () => {
    const reading = await collectWebGpu(withAdapter(APPLE));

    expect(reading).toMatchObject({
      status: "ok",
      value: {
        vendor: "apple",
        architecture: "metal-3",
        fallback: false,
        features: ["shader-f16", "texture-compression-astc"],
        limits: { maxTextureDimension2D: 16384, maxBindGroups: 4, subgroupMaxSize: null },
      },
      summary: { key: "webgpu", params: { vendor: "apple", architecture: "metal-3", features: 2 } },
    });
  });

  it("shows question marks when the browser empties the description (Brave)", async () => {
    const reading = await collectWebGpu(
      withAdapter({ ...APPLE, info: { vendor: "", architecture: "" } }),
    );

    expect(reading.status === "ok" && reading.summary.params).toMatchObject({
      vendor: "?",
      architecture: "?",
    });
  });

  it("works without adapter info (older browsers)", async () => {
    const { info: _, ...withoutInfo } = APPLE;

    const reading = await collectWebGpu(withAdapter(withoutInfo));

    expect(reading.status === "ok" && reading.value).toMatchObject({
      vendor: "",
      architecture: "",
    });
  });

  it("is blocked when the adapter request is refused", async () => {
    const reading = await collectWebGpu({
      navigator: {
        gpu: {
          requestAdapter: async () => {
            throw new DOMException("denied", "SecurityError");
          },
        },
      },
    });

    expect(reading).toEqual({ status: "blocked" });
  });

  it.each([
    ["no adapter", withAdapter(null)],
    ["no WebGPU", { navigator: {} }],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectWebGpu(source)).resolves.toEqual({ status: "unsupported" });
  });
});
