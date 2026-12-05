import type { SignalReading } from "@/signals/types/signal.types";

/** The maths functions the signal uses; only those with engine-specific last digits are needed. */
export type MathSource = Pick<
  Math,
  | "acos"
  | "acosh"
  | "asinh"
  | "atanh"
  | "atan"
  | "sin"
  | "sinh"
  | "cos"
  | "cosh"
  | "tan"
  | "tanh"
  | "exp"
  | "expm1"
  | "log1p"
  | "cbrt"
  | "pow"
  | "PI"
>;

/**
 * Evaluates a fixed set of maths expressions whose last digits differ between JavaScript engines and
 * the system maths libraries they use (the FingerprintJS "math" component). The card shows
 * `tan(-1e300)`, the best-known example. Always `ok`: every engine has `Math`.
 *
 * @param math Defaults to the global `Math`; tests pass a fake.
 * @example
 * await collectMath(); // summary "tan(-1e300) = -1.4214488238747245"
 */
export async function collectMath(math: MathSource = Math): Promise<SignalReading> {
  const value = {
    acos: math.acos(0.12312423423423424),
    acosh: math.acosh(1e308),
    asinh: math.asinh(1),
    atanh: math.atanh(0.5),
    atan: math.atan(0.5),
    sin: math.sin(-1e300),
    sinh: math.sinh(1),
    cos: math.cos(10.000000000123),
    cosh: math.cosh(1),
    tan: math.tan(-1e300),
    tanh: math.tanh(1),
    exp: math.exp(1),
    expm1: math.expm1(1),
    log1p: math.log1p(10),
    cbrt: math.cbrt(100),
    powPi: math.pow(math.PI, -100),
  };

  return { status: "ok", value, summary: { key: "math", params: { sample: String(value.tan) } } };
}
