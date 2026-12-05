import { describe, expect, it } from "vitest";
import { createSafeStorage } from "@/shared/utils/safe-storage.utils";

/** A storage that throws like a full or blocked localStorage does. */
const blockedStorage = {
  getItem: () => {
    throw new DOMException("blocked", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("full", "QuotaExceededError");
  },
  removeItem: () => {
    throw new DOMException("blocked", "SecurityError");
  },
} as unknown as Storage;

describe("createSafeStorage", () => {
  it("reads, writes and removes values of a working storage", () => {
    const storage = createSafeStorage(() => localStorage);

    storage.setItem("key", "value");
    expect(storage.getItem("key")).toBe("value");
    storage.removeItem("key");
    expect(storage.getItem("key")).toBeNull();
  });

  it("never throws when the storage is blocked or full", () => {
    const storage = createSafeStorage(() => blockedStorage);

    expect(storage.getItem("key")).toBeNull();
    expect(() => storage.setItem("key", "value")).not.toThrow();
    expect(() => storage.removeItem("key")).not.toThrow();
  });

  it("never throws when there is no storage at all", () => {
    const storage = createSafeStorage(() => {
      throw new ReferenceError("localStorage is not defined");
    });

    expect(storage.getItem("key")).toBeNull();
    expect(() => storage.setItem("key", "value")).not.toThrow();
  });
});
