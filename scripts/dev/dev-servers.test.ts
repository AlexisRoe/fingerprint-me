import { describe, expect, it, vi } from "vitest";
import {
  type ChildLike,
  createLinePrefixer,
  type OutputLike,
  runDevServers,
  waitForPort,
} from "./dev-servers.ts";

/** A fake child process whose output and exit the test drives. */
function fakeChild() {
  const listeners: { stdout?: (chunk: string) => void; exit?: (code: number | null) => void } = {};
  const output = (name: "stdout"): OutputLike => ({
    on: (_event, listener) => {
      listeners[name] = (chunk) => listener(chunk);
    },
  });
  const child: ChildLike & { killed: string[] } = {
    killed: [],
    stdout: output("stdout"),
    stderr: null,
    once: (_event, listener) => {
      listeners.exit = listener;
    },
    kill: (signal) => {
      child.killed.push(signal ?? "SIGTERM");
      queueMicrotask(() => listeners.exit?.(null));
      return true;
    },
  };
  return {
    child,
    print: (chunk: string) => listeners.stdout?.(chunk),
    exit: (code: number) => listeners.exit?.(code),
  };
}

/** Runs the dev servers with fakes; `ready` is what waiting for the worker resolves to. */
function run(ready: Promise<boolean> = Promise.resolve(true)) {
  const started: string[] = [];
  const children = { edge: fakeChild(), interface: fakeChild() };
  const lines: string[] = [];
  const servers = runDevServers({
    spawnScript: (script) => {
      started.push(script);
      return script === "dev:edge" ? children.edge.child : children.interface.child;
    },
    waitForEdge: () => ready,
    write: (line) => lines.push(line),
  });
  return { servers, started, children, lines };
}

describe("runDevServers", () => {
  it("starts the worker first and the interface once the worker listens", async () => {
    let listen: (ready: boolean) => void = () => {};
    const { started } = run(new Promise((resolve) => (listen = resolve)));

    await Promise.resolve();
    expect(started).toEqual(["dev:edge"]);

    listen(true);
    await vi.waitFor(() => expect(started).toEqual(["dev:edge", "dev:interface"]));
  });

  it("prefixes the output of each server", async () => {
    const { children, lines } = run();
    await vi.waitFor(() => expect(lines).toBeDefined());

    children.edge.print("Ready on http://localhost:8787\n");
    await vi.waitFor(() => expect(lines).toContain("[edge] Ready on http://localhost:8787"));
    children.interface.print("VITE ready\n");

    expect(lines).toContain("[interface] VITE ready");
  });

  it("stops the worker when the interface stops, and reports its exit code", async () => {
    const { servers, children, started } = run();
    await vi.waitFor(() => expect(started).toHaveLength(2));

    children.interface.exit(1);

    await expect(servers.done).resolves.toBe(1);
    expect(children.edge.child.killed).toEqual(["SIGTERM"]);
  });

  it("stops both on Ctrl+C and ends cleanly", async () => {
    const { servers, children, started } = run();
    await vi.waitFor(() => expect(started).toHaveLength(2));

    servers.stop();

    await expect(servers.done).resolves.toBe(0);
    expect(children.edge.child.killed).toEqual(["SIGTERM"]);
    expect(children.interface.child.killed).toEqual(["SIGTERM"]);
  });

  it("never starts the interface when the worker fails while building", async () => {
    let listen: (ready: boolean) => void = () => {};
    const { servers, children, started } = run(new Promise((resolve) => (listen = resolve)));

    children.edge.exit(2);
    listen(false);

    await expect(servers.done).resolves.toBe(2);
    expect(started).toEqual(["dev:edge"]);
  });

  it("starts the interface anyway when the worker never listens, and says so", async () => {
    const { started, lines } = run(Promise.resolve(false));

    await vi.waitFor(() => expect(started).toEqual(["dev:edge", "dev:interface"]));
    expect(lines).toContain("[edge] not listening on port 8787 yet; starting the interface anyway");
  });
});

describe("createLinePrefixer", () => {
  it("prefixes complete lines and keeps an unfinished one for the next chunk", () => {
    const prefixer = createLinePrefixer("[edge]");

    expect(prefixer.push("one\ntw")).toEqual(["[edge] one"]);
    expect(prefixer.push("o\r\nthree")).toEqual(["[edge] two"]);
    expect(prefixer.flush()).toEqual(["[edge] three"]);
    expect(prefixer.flush()).toEqual([]);
  });
});

describe("waitForPort", () => {
  it("resolves true as soon as the port accepts connections", async () => {
    const isOpen = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await expect(waitForPort(8787, { timeoutMs: 1000, intervalMs: 1, isOpen })).resolves.toBe(true);
    expect(isOpen).toHaveBeenCalledTimes(2);
  });

  it("gives up after the timeout", async () => {
    await expect(
      waitForPort(8787, { timeoutMs: 20, intervalMs: 5, isOpen: async () => false }),
    ).resolves.toBe(false);
  });

  it("gives up when cancelled, e.g. because the worker ended", async () => {
    const isOpen = vi.fn(async () => false);

    await expect(
      waitForPort(8787, { timeoutMs: 1000, intervalMs: 1, isOpen, cancelled: () => true }),
    ).resolves.toBe(false);
    expect(isOpen).not.toHaveBeenCalled();
  });

  it("finds a real closed port closed", async () => {
    await expect(waitForPort(1, { timeoutMs: 0, intervalMs: 1 })).resolves.toBe(false);
  });
});
