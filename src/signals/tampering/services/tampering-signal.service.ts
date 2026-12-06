import {
  AT_SIGN_STACK_PATTERN,
  NATIVE_SOURCE_PATTERN,
  TAMPERING_INSTANCES,
  TAMPERING_TARGETS,
  type TamperingTarget,
  V8_STACK_PATTERN,
} from "@/signals/tampering/constants/tampering.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** Any function; only its source text, name and own properties are inspected, it is never called. */
type InspectedFunction = (...args: never[]) => unknown;

/** The format of `Error.stack`, which names the JavaScript engine regardless of the user agent. */
type StackStyle = "v8" | "firefoxSafari" | "unknown";

/** What the tampering signal inspects. */
export interface TamperingSource {
  /** The global object (`window`), holding the interfaces and the `navigator` and `screen` objects. */
  globals?: Record<string, unknown>;
  /**
   * Gives a function's source text; defaults to the original `Function.prototype.toString`, taken when
   * this module loads. Tests pass a fake that prints chosen functions as built in. Not named `toString`,
   * which every object inherits.
   */
  sourceTextOf?: (fn: InspectedFunction) => string;
  /** Produces an `Error.stack`; defaults to a fresh error's. */
  errorStack?: () => unknown;
}

/** `Function.prototype.toString` as it was when the page loaded this module. */
const originalToString = Function.prototype.toString;

/** The default source text reader. */
const sourceText = (fn: InspectedFunction) => originalToString.call(fn);

/** Whether `fn` looks exactly like the built-in `name` of the browser. */
function looksNative(
  fn: unknown,
  name: string,
  kind: TamperingTarget["kind"],
  readSource: (fn: InspectedFunction) => string,
): boolean {
  if (typeof fn !== "function") return false;
  const expectedName = kind === "getter" ? `get ${name}` : name;
  // Built-in methods and getters have no `prototype`; page functions written as `function` do.
  if (fn.name !== expectedName || Object.hasOwn(fn, "prototype")) return false;
  const match = NATIVE_SOURCE_PATTERN.exec(readSource(fn as InspectedFunction));
  return match?.[1] === name;
}

/**
 * The verdict for one target: `"absent"` when the browser lacks it, `"native"` when it looks built in,
 * `"patched"` otherwise (including when inspecting it throws).
 */
function inspect(
  globals: Record<string, unknown>,
  target: TamperingTarget,
  readSource: (fn: InspectedFunction) => string,
): "absent" | "native" | "patched" {
  try {
    const prototype = (globals[target.owner] as { prototype?: object } | undefined)?.prototype;
    if (!prototype) return "absent";
    const descriptor = Object.getOwnPropertyDescriptor(prototype, target.property);
    if (!descriptor) return "absent";
    const fn = target.kind === "getter" ? descriptor.get : descriptor.value;
    return looksNative(fn, target.property, target.kind, readSource) ? "native" : "patched";
  } catch {
    return "patched";
  }
}

/** Own properties of `navigator` and `screen` that shadow their prototype's, as `navigator.name`. */
function shadowed(globals: Record<string, unknown>): string[] {
  return TAMPERING_INSTANCES.flatMap(({ instance, owner }) => {
    try {
      const object = globals[instance];
      const prototype = (globals[owner] as { prototype?: object } | undefined)?.prototype;
      if (typeof object !== "object" || object === null || !prototype) return [];
      return Object.getOwnPropertyNames(object)
        .filter((name) => name in prototype)
        .map((name) => `${instance}.${name}`);
    } catch {
      return [`${instance}.*`];
    }
  });
}

/** The engine family the stack trace format points to. */
function stackStyle(stack: unknown): StackStyle {
  if (typeof stack !== "string") return "unknown";
  if (V8_STACK_PATTERN.test(stack)) return "v8";
  return AT_SIGN_STACK_PATTERN.test(stack) ? "firefoxSafari" : "unknown";
}

/**
 * Looks for signs that the browser lies: it checks whether the APIs fingerprinting scripts read
 * (`navigator.userAgent`, screen size, canvas and WebGL reads, time zone, `Function.prototype.toString`)
 * are still the browser's built-in code, the way anti-fraud scripts spot user agent switchers,
 * anti-fingerprinting extensions and bot frameworks. A replaced function is caught by its name, its
 * source text, a `prototype` built-ins lack, or a copy put directly on `navigator` or `screen`.
 * Nothing is called or changed. Also records the stack trace format (it names the real engine) and the
 * number of globals (extensions add some). Kept out of the ID. `unsupported` without a global object.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectTampering(); // summary "none of 21 checked functions patched"
 */
export async function collectTampering(
  source: TamperingSource = { globals: globalThis as unknown as Record<string, unknown> },
): Promise<SignalReading> {
  const globals = source.globals;
  if (!globals) return { status: "unsupported" };
  const readSource =
    Object.hasOwn(source, "sourceTextOf") && source.sourceTextOf ? source.sourceTextOf : sourceText;
  const errorStack = source.errorStack ?? (() => new Error("probe").stack);

  const verdicts = TAMPERING_TARGETS.map((target) => ({
    target,
    verdict: inspect(globals, target, readSource),
  }));
  const patched = [
    ...verdicts
      .filter(({ verdict }) => verdict === "patched")
      .map(({ target }) => `${target.owner}.${target.property}`),
    ...shadowed(globals),
  ].sort();
  const checked = verdicts.filter(({ verdict }) => verdict !== "absent").length;

  return {
    status: "ok",
    value: {
      patched,
      checked,
      stackStyle: stackStyle(errorStack()),
      globalCount: Object.getOwnPropertyNames(globals).length,
    },
    summary:
      patched.length > 0
        ? { key: "tampering", params: { count: patched.length, checked } }
        : { key: "tamperingNone", params: { checked } },
  };
}
