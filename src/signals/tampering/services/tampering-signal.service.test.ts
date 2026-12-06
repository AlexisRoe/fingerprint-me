import { describe, expect, it } from "vitest";
import {
  TAMPERING_INSTANCES,
  TAMPERING_TARGETS,
} from "@/signals/tampering/constants/tampering.constants";
import {
  collectTampering,
  type TamperingSource,
} from "@/signals/tampering/services/tampering-signal.service";

type AnyFunction = (...args: never[]) => unknown;

/** Functions that look built in: our fake `toString` prints them as `[native code]`. */
const nativeFunctions = new WeakSet<AnyFunction>();

/** Marks `fn` as built in, named `name` as the browser names it. */
function native<T extends AnyFunction>(fn: T, name: string): T {
  Object.defineProperty(fn, "name", { value: name });
  nativeFunctions.add(fn);
  return fn;
}

/** `Function.prototype.toString` as a browser answers it for built-in and page functions. */
const fakeSourceText = (fn: AnyFunction) =>
  nativeFunctions.has(fn)
    ? `function ${fn.name}() { [native code] }`
    : Function.prototype.toString.call(fn);

/** A browser window in which every checked API is untouched. */
function cleanWindow(): Record<string, unknown> {
  const globals: Record<string, { prototype: Record<string, unknown> }> = {};
  for (const { owner, property, kind } of TAMPERING_TARGETS) {
    globals[owner] ??= { prototype: {} };
    Object.defineProperty(
      globals[owner].prototype,
      property,
      kind === "getter"
        ? { get: native(() => 1, `get ${property}`), configurable: true, enumerable: true }
        : { value: native(() => 1, property), configurable: true, writable: true },
    );
  }
  const window: Record<string, unknown> = { ...globals };
  for (const { instance, owner } of TAMPERING_INSTANCES) {
    window[instance] = Object.create(globals[owner]?.prototype ?? null);
  }
  return window;
}

/** The prototype of `owner` in `window`. */
const prototypeOf = (window: Record<string, unknown>, owner: string) =>
  (window[owner] as { prototype: object }).prototype;

/** Reads `window` with the fake `toString` and a V8 stack. */
const read = (window: Record<string, unknown>, overrides: Partial<TamperingSource> = {}) =>
  collectTampering({
    globals: window,
    sourceTextOf: fakeSourceText,
    errorStack: () => "Error\n    at probe (https://example.test/app.js:1:2)",
    ...overrides,
  });

describe("collectTampering", () => {
  it("finds nothing patched in an untouched browser", async () => {
    const window = cleanWindow();

    await expect(read(window)).resolves.toEqual({
      status: "ok",
      value: {
        patched: [],
        checked: TAMPERING_TARGETS.length,
        stackStyle: "v8",
        globalCount: Object.getOwnPropertyNames(window).length,
      },
      summary: { key: "tamperingNone", params: { checked: TAMPERING_TARGETS.length } },
    });
  });

  it("finds a getter replaced by a page function (a spoofing extension)", async () => {
    const window = cleanWindow();
    Object.defineProperty(prototypeOf(window, "Navigator"), "hardwareConcurrency", {
      get: function hardwareConcurrency() {
        return 8;
      },
    });

    await expect(read(window)).resolves.toMatchObject({
      value: { patched: ["Navigator.hardwareConcurrency"] },
      summary: { key: "tampering", params: { count: 1, checked: TAMPERING_TARGETS.length } },
    });
  });

  it("finds a value put directly on the navigator object", async () => {
    const window = cleanWindow();
    Object.defineProperty(window.navigator as object, "webdriver", { get: () => false });

    await expect(read(window)).resolves.toMatchObject({
      value: { patched: ["navigator.webdriver"] },
    });
  });

  it("finds a getter turned into a plain value", async () => {
    const window = cleanWindow();
    Object.defineProperty(prototypeOf(window, "Screen"), "width", { value: 1920 });

    await expect(read(window)).resolves.toMatchObject({ value: { patched: ["Screen.width"] } });
  });

  it("finds a built-in function moved to another name", async () => {
    const window = cleanWindow();
    const borrowed = native(() => 1, "get width");
    Object.defineProperty(prototypeOf(window, "Navigator"), "userAgent", { get: borrowed });

    await expect(read(window)).resolves.toMatchObject({
      value: { patched: ["Navigator.userAgent"] },
    });
  });

  it("finds a replacement that hides behind a patched toString but has a prototype", async () => {
    const window = cleanWindow();
    const disguised = native(function toDataURL() {
      return "data:,";
    }, "toDataURL");
    Object.defineProperty(prototypeOf(window, "HTMLCanvasElement"), "toDataURL", {
      value: disguised,
    });

    await expect(read(window)).resolves.toMatchObject({
      value: { patched: ["HTMLCanvasElement.toDataURL"] },
    });
  });

  it("finds a function wrapped in a Proxy, whose source text has lost its name", async () => {
    const window = cleanWindow();
    const prototype = prototypeOf(window, "Navigator");
    const original = Object.getOwnPropertyDescriptor(prototype, "platform")?.get as AnyFunction;
    const proxy = new Proxy(original, {});
    Object.defineProperty(prototype, "platform", { get: proxy });

    await expect(
      read(window, {
        sourceTextOf: (fn) => (fn === proxy ? "function () { [native code] }" : fakeSourceText(fn)),
      }),
    ).resolves.toMatchObject({ value: { patched: ["Navigator.platform"] } });
  });

  it("counts an API whose description cannot even be read as patched", async () => {
    const window = cleanWindow();
    window.Screen = {
      prototype: new Proxy(
        {},
        {
          getOwnPropertyDescriptor: () => {
            throw new Error("trap");
          },
        },
      ),
    };

    const reading = await read(window);

    expect(reading.status === "ok" && reading.value).toMatchObject({
      patched: expect.arrayContaining(["Screen.width", "Screen.height"]),
    });
  });

  it("counts a function whose toString throws as patched", async () => {
    const window = cleanWindow();

    const reading = await read(window, {
      sourceTextOf: (fn) => {
        if (fn.name === "get languages") throw new TypeError("not a function");
        return fakeSourceText(fn);
      },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      patched: ["Navigator.languages"],
    });
  });

  it("skips APIs the browser does not have (deviceMemory outside Chromium)", async () => {
    const window = cleanWindow();
    delete (prototypeOf(window, "Navigator") as Record<string, unknown>).deviceMemory;
    delete window.WebGLRenderingContext;

    const reading = await read(window);

    expect(reading.status === "ok" && reading.value).toMatchObject({ patched: [] });
    expect(reading.status === "ok" && (reading.value as { checked: number }).checked).toBeLessThan(
      TAMPERING_TARGETS.length - 1,
    );
  });

  it.each([
    ["Chrome", "Error\n    at probe (https://example.test/app.js:1:2)", "v8"],
    ["Firefox and Safari", "probe@https://example.test/app.js:1:2\n", "firefoxSafari"],
    ["an unknown engine", "something else", "unknown"],
    ["a missing stack", undefined, "unknown"],
  ])("recognises the stack trace format of %s", async (_, stack, style) => {
    const reading = await read(cleanWindow(), { errorStack: () => stack });

    expect(reading.status === "ok" && reading.value).toMatchObject({ stackStyle: style });
  });

  it("checks the real toString when none is passed", async () => {
    const reading = await collectTampering({ globals: { Function } });

    expect(reading.status === "ok" && reading.value).toMatchObject({ patched: [], checked: 1 });
  });

  it("is unsupported without a window", async () => {
    await expect(collectTampering({})).resolves.toEqual({ status: "unsupported" });
  });
});
