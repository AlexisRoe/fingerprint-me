import { afterEach, describe, expect, it } from "vitest";
import { collectBlocker } from "@/signals/blocker/services/blocker-signal.service";

/** A stylesheet that hides the bait the way a filter list would. */
function installBlockerRule(rule: string): HTMLStyleElement {
  const style = document.createElement("style");
  style.textContent = rule;
  document.head.append(style);
  return style;
}

afterEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("collectBlocker", () => {
  it("reports no blocker when the bait stays visible", async () => {
    await expect(collectBlocker({ document, getComputedStyle }, 0)).resolves.toEqual({
      status: "ok",
      value: { blocked: false },
      summary: { key: "blockerNone" },
    });
  });

  it.each([
    ["hides it with display: none", ".adsbox { display: none !important; }"],
    ["hides it with visibility: hidden", ".ad-banner { visibility: hidden !important; }"],
  ])("detects a blocker that %s", async (_, rule) => {
    installBlockerRule(rule);

    await expect(collectBlocker({ document, getComputedStyle }, 0)).resolves.toMatchObject({
      value: { blocked: true },
      summary: { key: "blockerFound" },
    });
  });

  it("detects a blocker that removes the bait", async () => {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) (node as Element).remove();
      }
    });
    observer.observe(document.body, { childList: true });

    const reading = await collectBlocker({ document, getComputedStyle }, 0);
    observer.disconnect();

    expect(reading).toMatchObject({ value: { blocked: true } });
  });

  it("always removes the bait again", async () => {
    await collectBlocker({ document, getComputedStyle }, 0);

    expect(document.body.children).toHaveLength(0);
  });

  it("is unsupported without a document", async () => {
    await expect(collectBlocker({}, 0)).resolves.toEqual({ status: "unsupported" });
  });
});
