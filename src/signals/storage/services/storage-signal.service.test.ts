import { describe, expect, it } from "vitest";
import { collectStorage } from "@/signals/storage/services/storage-signal.service";

describe("collectStorage", () => {
  it("reads the allowed storage and the quota in GB", async () => {
    const reading = await collectStorage({
      navigator: {
        cookieEnabled: true,
        storage: { estimate: async () => ({ quota: 299_412_345_678, usage: 1234 }) },
      },
      localStorage: {},
      sessionStorage: {},
      indexedDB: {},
    });

    expect(reading).toEqual({
      status: "ok",
      value: {
        cookies: true,
        localStorage: true,
        sessionStorage: true,
        indexedDB: true,
        quotaGb: 299.4,
        usageBytes: 1234,
      },
      summary: { key: "storageQuota", params: { cookies: { token: "on" }, quota: 299.4 } },
    });
  });

  it("shows a small private-window quota", async () => {
    const reading = await collectStorage({
      navigator: {
        cookieEnabled: true,
        storage: { estimate: async () => ({ quota: 120_000_000 }) },
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ quotaGb: 0.1 });
  });

  it("works without the Storage API and with cookies off", async () => {
    const reading = await collectStorage({ navigator: { cookieEnabled: false } });

    expect(reading).toEqual({
      status: "ok",
      value: {
        cookies: false,
        localStorage: false,
        sessionStorage: false,
        indexedDB: false,
        quotaGb: null,
        usageBytes: null,
      },
      summary: { key: "storageNoQuota", params: { cookies: { token: "off" } } },
    });
  });

  it("treats storage that throws on access as unavailable", async () => {
    const source = Object.defineProperty({ navigator: {} }, "localStorage", {
      get() {
        throw new DOMException("denied", "SecurityError");
      },
    });

    const reading = await collectStorage(source);

    expect(reading.status === "ok" && reading.value).toMatchObject({ localStorage: false });
  });

  it("ignores a failing estimate", async () => {
    const reading = await collectStorage({
      navigator: {
        storage: {
          estimate: async () => {
            throw new Error("no");
          },
        },
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      quotaGb: null,
      usageBytes: null,
    });
  });

  it.each([
    ["negative", -1],
    ["NaN", Number.NaN],
    ["a string", "1234"],
  ])("ignores a usage that is %s", async (_, usage) => {
    const reading = await collectStorage({
      navigator: {
        storage: { estimate: async () => ({ quota: 1e9, usage: usage as number }) },
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ usageBytes: null });
  });

  it("is unsupported without a navigator", async () => {
    await expect(collectStorage({})).resolves.toEqual({ status: "unsupported" });
  });
});
