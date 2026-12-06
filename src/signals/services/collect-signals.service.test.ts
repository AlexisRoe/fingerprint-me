import { afterEach, describe, expect, it, vi } from "vitest";
import { collectSignals } from "@/signals/services/collect-signals.service";
import type { CollectContext, SignalDefinition, SignalReading } from "@/signals/types/signal.types";

/** A run context whose server is unreachable. */
const CONTEXT: CollectContext = { serverInfo: async () => null, cssProbe: async () => null };

/** Runs the signals with {@link CONTEXT}. */
const run = (definitions: SignalDefinition[], timeoutMs: number) =>
  collectSignals(definitions, timeoutMs, CONTEXT);

/** A minimal definition whose collector is `collect`. */
function definition(
  id: SignalDefinition["id"],
  collect: (context: CollectContext) => Promise<SignalReading>,
  runLast = false,
): SignalDefinition {
  return {
    id,
    category: "device",
    source: "script",
    identifies: 1,
    stability: 1,
    entropyBits: 1,
    partOfId: true,
    runLast,
    collect,
  };
}

const ok = (value: number): SignalReading => ({
  status: "ok",
  value,
  summary: { key: "cpuCores", params: { cores: value } },
});

afterEach(() => {
  vi.useRealTimers();
});

describe("collectSignals", () => {
  it("reads every signal and hashes the successful ones, in definition order", async () => {
    const results = await run(
      [
        definition("screen", async () => ok(1)),
        definition("cpu", async () => ({ status: "unsupported" })),
      ],
      1000,
    );

    expect(results.map((result) => result.id)).toEqual(["screen", "cpu"]);
    expect(results[0]?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(results[1]).toEqual({ id: "cpu", reading: { status: "unsupported" }, hash: null });
  });

  it("reports a signal that throws or rejects as failed without stopping the others", async () => {
    const results = await run(
      [
        definition("screen", () => {
          throw new Error("boom");
        }),
        definition("cpu", () => Promise.reject(new Error("nope"))),
        definition("touch", async () => ok(3)),
      ],
      1000,
    );

    expect(results.map((result) => result.reading.status)).toEqual(["failed", "failed", "ok"]);
  });

  it("reports a signal that takes too long as failed", async () => {
    vi.useFakeTimers();
    const pending = run([definition("voices", () => new Promise<SignalReading>(() => {}))], 3000);

    await vi.advanceTimersByTimeAsync(3000);

    expect((await pending)[0]?.reading).toEqual({ status: "failed" });
  });

  it("runs the run-last signals after all others, one at a time", async () => {
    const order: string[] = [];
    const track = (id: SignalDefinition["id"], runLast = false) =>
      definition(
        id,
        async () => {
          order.push(`start ${id}`);
          await Promise.resolve();
          order.push(`end ${id}`);
          return ok(1);
        },
        runLast,
      );

    const results = await run(
      [track("webgl", true), track("screen"), track("webgpu", true), track("cpu")],
      1000,
    );

    expect(order.slice(4)).toEqual(["start webgl", "end webgl", "start webgpu", "end webgpu"]);
    expect(results.map((result) => result.id)).toEqual(["webgl", "screen", "webgpu", "cpu"]);
  });

  it("keeps the reading but no hash when Web Crypto fails", async () => {
    const digest = vi.spyOn(crypto.subtle, "digest").mockRejectedValue(new Error("insecure"));

    const results = await run([definition("screen", async () => ok(1))], 1000);
    digest.mockRestore();

    expect(results[0]).toMatchObject({ reading: { status: "ok" }, hash: null });
  });

  it("hands every signal the run's shared context", async () => {
    const seen: CollectContext[] = [];
    const remember = (context: CollectContext) => {
      seen.push(context);
      return Promise.resolve(ok(1));
    };

    await collectSignals(
      [definition("screen", remember), definition("cpu", remember)],
      1000,
      CONTEXT,
    );

    expect(seen).toEqual([CONTEXT, CONTEXT]);
  });

  it("returns nothing for no signals", async () => {
    await expect(run([], 1000)).resolves.toEqual([]);
  });
});
