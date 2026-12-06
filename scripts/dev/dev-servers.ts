import { connect } from "node:net";

/** Port of the local worker (`npm run dev:edge`); the interface's dev server proxies `/api` to it. */
export const EDGE_PORT = 8787;

/** Host both dev servers listen on. */
export const DEV_HOST = "localhost";

/** Longest to wait for the worker before starting the interface anyway, in ms (it builds first). */
export const EDGE_START_TIMEOUT_MS = 120_000;

/** How often to look whether the worker listens yet, in milliseconds. */
export const EDGE_POLL_MS = 250;

/** The npm scripts `npm run dev` starts, and the prefix of their output lines. */
export const DEV_SCRIPTS = {
  edge: { script: "dev:edge", prefix: "[edge]" },
  interface: { script: "dev:interface", prefix: "[interface]" },
} as const;

/** A readable output stream of a child process. */
export interface OutputLike {
  /** Subscribes to output chunks. */
  on: (event: "data", listener: (chunk: Buffer | string) => void) => unknown;
}

/** The part of a child process the runner uses. */
export interface ChildLike {
  /** Standard output, when piped. */
  stdout: OutputLike | null;
  /** Standard error, when piped. */
  stderr: OutputLike | null;
  /** Subscribes to the process ending. */
  once: (event: "exit", listener: (code: number | null) => void) => unknown;
  /** Stops the process. */
  kill: (signal?: NodeJS.Signals) => boolean;
}

/** Everything {@link runDevServers} needs from the outside; tests pass fakes. */
export interface DevServerDependencies {
  /** Starts `npm run <script>`. */
  spawnScript: (script: string) => ChildLike;
  /** Resolves `true` once the worker listens, `false` after the timeout. */
  waitForEdge: () => Promise<boolean>;
  /** Writes one line of output (already prefixed). */
  write: (line: string) => void;
}

/** The running dev servers. */
export interface DevServers {
  /** Resolves with the exit code once both have stopped. */
  done: Promise<number>;
  /** Stops both servers (Ctrl+C). */
  stop: () => void;
}

/** Splits output chunks into lines with a prefix; keeps an unfinished line until it is complete. */
export interface LinePrefixer {
  /** Adds a chunk; returns the lines it completed. */
  push: (chunk: string) => string[];
  /** Returns the unfinished last line, if any. */
  flush: () => string[];
}

/**
 * Prefixes every output line of a process, so the output of two servers in one terminal stays
 * readable.
 *
 * @example
 * createLinePrefixer("[edge]").push("Ready on http://localhost:8787\n"); // ["[edge] Ready on …"]
 */
export function createLinePrefixer(prefix: string): LinePrefixer {
  let pending = "";
  return {
    push: (chunk) => {
      const lines = `${pending}${chunk}`.split(/\r?\n/);
      pending = lines.pop() ?? "";
      return lines.map((line) => `${prefix} ${line}`);
    },
    flush: () => {
      const rest = pending;
      pending = "";
      return rest ? [`${prefix} ${rest}`] : [];
    },
  };
}

/** Whether something accepts TCP connections on `host:port` right now. */
export function portIsOpen(port: number, host: string = DEV_HOST): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ port, host });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

/** Options of {@link waitForPort}. */
export interface WaitForPortOptions {
  /** Longest to wait, in milliseconds. */
  timeoutMs: number;
  /** Pause between attempts, in milliseconds. */
  intervalMs: number;
  /** Checks the port once; {@link portIsOpen} by default. */
  isOpen?: () => Promise<boolean>;
  /** Whether to give up early (e.g. the worker process ended). */
  cancelled?: () => boolean;
}

/**
 * Waits until a port accepts connections. Resolves `true` once it does, `false` after the timeout
 * or when cancelled.
 *
 * @example
 * await waitForPort(8787, { timeoutMs: 120_000, intervalMs: 250 });
 */
export async function waitForPort(port: number, options: WaitForPortOptions): Promise<boolean> {
  const isOpen = options.isOpen ?? (() => portIsOpen(port));
  const deadline = Date.now() + options.timeoutMs;
  while (!options.cancelled?.()) {
    if (await isOpen()) return true;
    if (Date.now() + options.intervalMs > deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, options.intervalMs));
  }
  return false;
}

/**
 * Runs the whole app locally, as `npm run dev` does: starts the worker (`dev:edge`, which builds
 * first), waits until it listens, then starts the interface's dev server (`dev:interface`), so the
 * first page load already reaches `/api`. Output of both is prefixed. When either stops (or
 * `stop()` is called), the other is stopped too; `done` resolves with the first non-zero exit code,
 * else 0. If the worker never listens, the interface starts anyway and a hint is written.
 *
 * @example
 * const servers = runDevServers({ spawnScript, waitForEdge, write: console.log });
 * process.on("SIGINT", servers.stop);
 * process.exitCode = await servers.done;
 */
export function runDevServers(dependencies: DevServerDependencies): DevServers {
  const children = new Set<ChildLike>();
  const exits: Array<Promise<number>> = [];
  let stopping = false;

  const stop = () => {
    stopping = true;
    for (const child of children) child.kill("SIGTERM");
  };

  const start = (name: keyof typeof DEV_SCRIPTS) => {
    const { script, prefix } = DEV_SCRIPTS[name];
    const child = dependencies.spawnScript(script);
    children.add(child);
    for (const stream of [child.stdout, child.stderr]) {
      const prefixer = createLinePrefixer(prefix);
      stream?.on("data", (chunk) => {
        for (const line of prefixer.push(String(chunk))) dependencies.write(line);
      });
    }
    exits.push(
      new Promise((resolve) => {
        child.once("exit", (code) => {
          children.delete(child);
          if (!stopping) stop();
          resolve(code ?? 0);
        });
      }),
    );
  };

  const done = (async () => {
    start("edge");
    const ready = await dependencies.waitForEdge();
    if (!stopping) {
      if (!ready) {
        dependencies.write(
          `${DEV_SCRIPTS.edge.prefix} not listening on port ${EDGE_PORT} yet; starting the interface anyway`,
        );
      }
      start("interface");
    }
    const codes = await Promise.all(exits);
    return codes.find((code) => code !== 0) ?? 0;
  })();

  return { done, stop };
}
