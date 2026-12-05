import { describe, expect, it } from "vitest";
import { PERMISSION_NAMES } from "@/signals/permissions/constants/permissions.constants";
import { collectPermissions } from "@/signals/permissions/services/permissions-signal.service";

describe("collectPermissions", () => {
  it("records each permission's state and counts them", async () => {
    const states: Record<string, PermissionState> = {
      geolocation: "granted",
      notifications: "denied",
      camera: "prompt",
    };
    const reading = await collectPermissions({
      navigator: {
        permissions: {
          query: async ({ name }) => {
            const state = states[name];
            if (!state) throw new TypeError(`unknown permission ${name}`);
            return { state };
          },
        },
      },
    });

    expect(reading.status).toBe("ok");
    if (reading.status !== "ok") return;
    expect(reading.value).toMatchObject({
      geolocation: "granted",
      notifications: "denied",
      camera: "prompt",
      midi: "unsupported",
    });
    expect(Object.keys(reading.value as object)).toHaveLength(PERMISSION_NAMES.length);
    expect(reading.summary).toEqual({
      key: "permissions",
      params: { granted: 1, denied: 1, prompt: 1 },
    });
  });

  it("is unsupported without the Permissions API", async () => {
    await expect(collectPermissions({ navigator: {} })).resolves.toEqual({ status: "unsupported" });
  });
});
