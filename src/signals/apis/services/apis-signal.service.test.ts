import { describe, expect, it } from "vitest";
import { API_PATHS } from "@/signals/apis/constants/apis.constants";
import { collectApis } from "@/signals/apis/services/apis-signal.service";

describe("collectApis", () => {
  it("lists the interfaces that exist, sorted", async () => {
    const reading = await collectApis({
      navigator: { usb: {}, bluetooth: {} },
      PaymentRequest: class {},
    });

    expect(reading).toEqual({
      status: "ok",
      value: ["PaymentRequest", "navigator.bluetooth", "navigator.usb"],
      summary: { key: "apis", params: { present: 3, tested: API_PATHS.length } },
    });
  });

  it.each([
    ["missing", {}],
    ["null", { navigator: { usb: null } }],
    ["undefined", { navigator: { usb: undefined } }],
    ["behind a missing parent", { navigator: null }],
  ])("does not count an interface that is %s", async (_, root) => {
    const reading = await collectApis(root);

    expect(reading.status === "ok" && reading.value).toEqual([]);
  });

  it("does not count a getter that throws", async () => {
    const navigator = Object.defineProperty({}, "usb", {
      get() {
        throw new Error("SecurityError");
      },
    });

    const reading = await collectApis({ navigator });

    expect(reading.status === "ok" && reading.value).toEqual([]);
  });
});
