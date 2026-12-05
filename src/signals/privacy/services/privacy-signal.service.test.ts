import { describe, expect, it } from "vitest";
import { collectPrivacy } from "@/signals/privacy/services/privacy-signal.service";

describe("collectPrivacy", () => {
  it.each([
    [{ doNotTrack: "1", globalPrivacyControl: true }, true, true],
    [{ doNotTrack: null, globalPrivacyControl: false }, false, false],
    [{ doNotTrack: "unspecified" }, false, false],
    [{ doNotTrack: "0", globalPrivacyControl: true }, false, true],
  ])("reads %j", async (navigator, dnt, gpc) => {
    await expect(collectPrivacy({ navigator })).resolves.toEqual({
      status: "ok",
      value: { doNotTrack: dnt, globalPrivacyControl: gpc },
      summary: {
        key: "privacy",
        params: { dnt: { token: dnt ? "on" : "off" }, gpc: { token: gpc ? "on" : "off" } },
      },
    });
  });

  it("reads Do Not Track from window in old browsers", async () => {
    const reading = await collectPrivacy({ navigator: {}, doNotTrack: "1" });

    expect(reading.status === "ok" && reading.value).toMatchObject({ doNotTrack: true });
  });

  it("is unsupported without a navigator", async () => {
    await expect(collectPrivacy({})).resolves.toEqual({ status: "unsupported" });
  });
});
