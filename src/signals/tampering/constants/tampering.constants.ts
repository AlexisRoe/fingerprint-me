/** How a checked API is defined on its prototype: an accessor property or a method. */
export type TamperingKind = "getter" | "method";

/** One built-in API that fingerprinting scripts read and spoofing tools patch. */
export interface TamperingTarget {
  /** The global interface whose prototype holds it, e.g. `"Navigator"`. */
  owner: string;
  /** Its name on the prototype, e.g. `"userAgent"`. */
  property: string;
  /** Whether it is read as a getter or called as a method. */
  kind: TamperingKind;
}

/** One global object that must not carry its own copy of a prototype property. */
export interface TamperingInstance {
  /** The global's name, e.g. `"navigator"`. */
  instance: string;
  /** The interface it is an instance of, e.g. `"Navigator"`. */
  owner: string;
}

/**
 * The APIs checked for patches: the ones user agent switchers, anti-fingerprinting extensions and bot
 * frameworks replace to lie about the browser, plus `Function.prototype.toString`, which they patch to
 * hide the other replacements.
 */
export const TAMPERING_TARGETS: readonly TamperingTarget[] = [
  { owner: "Navigator", property: "userAgent", kind: "getter" },
  { owner: "Navigator", property: "platform", kind: "getter" },
  { owner: "Navigator", property: "vendor", kind: "getter" },
  { owner: "Navigator", property: "language", kind: "getter" },
  { owner: "Navigator", property: "languages", kind: "getter" },
  { owner: "Navigator", property: "hardwareConcurrency", kind: "getter" },
  { owner: "Navigator", property: "deviceMemory", kind: "getter" },
  { owner: "Navigator", property: "maxTouchPoints", kind: "getter" },
  { owner: "Navigator", property: "webdriver", kind: "getter" },
  { owner: "Screen", property: "width", kind: "getter" },
  { owner: "Screen", property: "height", kind: "getter" },
  { owner: "Screen", property: "colorDepth", kind: "getter" },
  { owner: "HTMLCanvasElement", property: "toDataURL", kind: "method" },
  { owner: "HTMLCanvasElement", property: "getContext", kind: "method" },
  { owner: "CanvasRenderingContext2D", property: "getImageData", kind: "method" },
  { owner: "CanvasRenderingContext2D", property: "measureText", kind: "method" },
  { owner: "WebGLRenderingContext", property: "getParameter", kind: "method" },
  { owner: "AudioBuffer", property: "getChannelData", kind: "method" },
  { owner: "Element", property: "getBoundingClientRect", kind: "method" },
  { owner: "Date", property: "getTimezoneOffset", kind: "method" },
  { owner: "Function", property: "toString", kind: "method" },
];

/** Globals checked for own properties that shadow their prototype's (a common, crude patch). */
export const TAMPERING_INSTANCES: readonly TamperingInstance[] = [
  { instance: "navigator", owner: "Navigator" },
  { instance: "screen", owner: "Screen" },
];

/**
 * The source text every engine gives a built-in function: `function name() { [native code] }`, with an
 * optional `get ` or `set ` before the name (Chromium); captures the bare name.
 */
export const NATIVE_SOURCE_PATTERN =
  /^function\s+(?:[gs]et\s+)?([\w$]+)\s*\(\)\s*\{\s*\[native code\]\s*\}$/;

/** A V8 stack line (Chromium, Node), e.g. `    at probe (app.js:1:2)`. */
export const V8_STACK_PATTERN = /^\s+at\s/m;

/** A SpiderMonkey or JavaScriptCore stack line (Firefox, Safari), e.g. `probe@app.js:1:2`. */
export const AT_SIGN_STACK_PATTERN = /^[^\s@]*@\S+:\d+/m;
