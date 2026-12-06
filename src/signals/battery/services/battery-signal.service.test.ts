import { describe, expect, it } from "vitest";
import { collectBattery } from "@/signals/battery/services/battery-signal.service";

describe("collectBattery", () => {
  it.each([
    [0.87, true, 87, "batteryCharging"],
    [0.304, false, 30, "batteryDischarging"],
    [1, true, 100, "batteryCharging"],
    [0, false, 0, "batteryDischarging"],
  ] as const)("reads level %s, charging %s", async (level, charging, percent, key) => {
    const reading = await collectBattery({
      navigator: { getBattery: async () => ({ level, charging }) },
    });

    expect(reading).toEqual({
      status: "ok",
      value: { level: percent, charging },
      summary: { key, params: { level: percent } },
    });
  });

  it("is unsupported in browsers without the Battery API", async () => {
    await expect(collectBattery({ navigator: {} })).resolves.toEqual({ status: "unsupported" });
  });

  it("is blocked when the browser refuses", async () => {
    const reading = await collectBattery({
      navigator: {
        getBattery: async () => {
          throw new DOMException("not allowed", "NotAllowedError");
        },
      },
    });

    expect(reading).toEqual({ status: "blocked" });
  });
});
