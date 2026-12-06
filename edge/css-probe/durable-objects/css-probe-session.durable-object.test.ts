import { describe, expect, it, vi } from "vitest";

// The workerd runtime module is not available in Node; a bare base class is all the object needs.
vi.mock("cloudflare:workers", () => ({ DurableObject: class {} }));

const { CssProbeSession } = await import(
  "@edge/css-probe/durable-objects/css-probe-session.durable-object"
);

describe("CssProbeSession", () => {
  it("records hits and hands them out once", async () => {
    const session = new CssProbeSession({} as never, {} as never);

    await expect(session.recordHit("grid", "yes")).resolves.toBe(true);
    await expect(session.recordHit("grid", "nope")).resolves.toBe(false);

    await expect(session.takeHits()).resolves.toEqual({ hits: { grid: ["yes"] } });
    await expect(session.takeHits()).resolves.toEqual({ hits: {} });
  });
});
