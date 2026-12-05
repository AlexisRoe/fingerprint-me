import { PERMISSION_NAMES } from "@/signals/permissions/constants/permissions.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** A permission's answer, or `unsupported` when the browser does not know the name. */
type PermissionAnswer = PermissionState | "unsupported";

/** What to ask the Permissions API about. */
interface PermissionQuery {
  /** Permission name, e.g. `"geolocation"`. */
  name: string;
}

/** The browser globals the permissions signal reads. */
export interface PermissionsSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** The Permissions API. */
    permissions?: {
      /** Asks a permission's state without prompting; rejects for unknown names. */
      query: (descriptor: PermissionQuery) => Promise<{ state: PermissionState }>;
    };
  };
}

/**
 * Asks, without any prompt, the state of a fixed list of permissions for this site. The card counts
 * the allowed, blocked and still-to-ask ones. `unsupported` without the Permissions API.
 *
 * @example
 * await collectPermissions(); // summary "0 allowed · 1 blocked · 11 ask"
 */
export async function collectPermissions(
  source: PermissionsSource = globalThis as unknown as PermissionsSource,
): Promise<SignalReading> {
  const permissions = source.navigator?.permissions;
  if (!permissions) return { status: "unsupported" };

  const answers = await Promise.all(
    PERMISSION_NAMES.map(async (name): Promise<[string, PermissionAnswer]> => {
      try {
        return [name, (await permissions.query({ name })).state];
      } catch {
        return [name, "unsupported"];
      }
    }),
  );
  const count = (state: PermissionAnswer) =>
    answers.filter(([, answer]) => answer === state).length;

  return {
    status: "ok",
    value: Object.fromEntries(answers),
    summary: {
      key: "permissions",
      params: { granted: count("granted"), denied: count("denied"), prompt: count("prompt") },
    },
  };
}
