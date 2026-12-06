import type { SignalReading } from "@/signals/types/signal.types";

/** The battery state the Battery Status API reports. */
export interface BatteryState {
  /** Charge level from 0 to 1. */
  level: number;
  /** Whether the device is plugged in. */
  charging: boolean;
}

/** The browser globals the battery signal reads. */
export interface BatterySource {
  /** The browser's `navigator`. */
  navigator?: {
    /** Chromium only; Firefox and Safari removed it because it was used for tracking. */
    getBattery?: () => Promise<BatteryState>;
  };
}

/**
 * Reads the battery level and charging state (Chromium only). Volatile: never part of the ID.
 * `unsupported` without the API, `blocked` when it is refused.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectBattery(); // summary "87 % · charging"
 */
export async function collectBattery(
  source: BatterySource = globalThis as unknown as BatterySource,
): Promise<SignalReading> {
  const getBattery = source.navigator?.getBattery;
  if (!getBattery) return { status: "unsupported" };

  let battery: BatteryState;
  try {
    battery = await getBattery.call(source.navigator);
  } catch {
    return { status: "blocked" };
  }
  const level = Math.round(battery.level * 100);
  const charging = Boolean(battery.charging);

  return {
    status: "ok",
    value: { level, charging },
    summary: { key: charging ? "batteryCharging" : "batteryDischarging", params: { level } },
  };
}
