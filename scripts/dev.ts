import { spawn } from "node:child_process";
import {
  type ChildLike,
  EDGE_POLL_MS,
  EDGE_PORT,
  EDGE_START_TIMEOUT_MS,
  runDevServers,
  waitForPort,
} from "./dev/dev-servers.ts";

/*
 * `npm run dev`: the interface (Vite) and the worker (wrangler) together in one terminal; see
 * `runDevServers`. No dependency: plain Node child processes.
 */

/** Whether children get their own process group, so stopping one stops everything it started. */
const OWN_PROCESS_GROUP = process.platform !== "win32";

/**
 * Starts `npm run <script>` with npm itself, whichever way npm was started. Stopping it stops its
 * whole process group, so `wrangler` behind `vite build && wrangler dev` never keeps port 8787.
 */
function spawnScript(script: string): ChildLike {
  const npmCli = process.env.npm_execpath;
  const [command, args] =
    npmCli?.endsWith(".js") || npmCli?.endsWith(".cjs")
      ? [process.execPath, [npmCli, "run", "--silent", script]]
      : ["npm", ["run", "--silent", script]];
  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? "1" },
    shell: !OWN_PROCESS_GROUP,
    detached: OWN_PROCESS_GROUP,
  });
  return {
    stdout: child.stdout,
    stderr: child.stderr,
    once: (event, listener) => child.once(event, listener),
    kill: (signal) => {
      if (OWN_PROCESS_GROUP && child.pid !== undefined) {
        try {
          process.kill(-child.pid, signal);
          return true;
        } catch {
          // The group is already gone; fall back to the process itself.
        }
      }
      return child.kill(signal);
    },
  };
}

let edgeEnded = false;
const servers = runDevServers({
  spawnScript: (script) => {
    const child = spawnScript(script);
    if (script === "dev:edge") child.once("exit", () => (edgeEnded = true));
    return child;
  },
  waitForEdge: () =>
    waitForPort(EDGE_PORT, {
      timeoutMs: EDGE_START_TIMEOUT_MS,
      intervalMs: EDGE_POLL_MS,
      cancelled: () => edgeEnded,
    }),
  write: (line) => process.stdout.write(`${line}\n`),
});

for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, servers.stop);
process.exitCode = await servers.done;
