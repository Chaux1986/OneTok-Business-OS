const SCALE = 10000n;

function toUnits(value: string): bigint {
  const [wholeRaw, fracRaw = ""] = value.trim().split(".");
  const negative = wholeRaw.startsWith("-");
  const whole = BigInt(wholeRaw.replace("-", "") || "0");
  const frac = BigInt(fracRaw.padEnd(4, "0").slice(0, 4) || "0");
  const units = whole * SCALE + frac;
  return negative ? -units : units;
}

function fromUnits(units: bigint): string {
  const negative = units < 0n;
  const abs = negative ? -units : units;
  const whole = (abs / SCALE).toString();
  const frac = (abs % SCALE).toString().padStart(4, "0");
  return `${negative ? "-" : ""}${whole}.${frac}`;
}

function roundDiv(dividend: bigint, divisor: bigint): bigint {
  const negative = (dividend < 0n) !== (divisor < 0n);
  const abs = dividend < 0n ? -dividend : dividend;
  const quotient = abs / divisor;
  const remainder = abs % divisor;
  const rounded = remainder >= divisor - remainder ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

export function mulDecimal(a: string, b: string): string {
  return fromUnits(roundDiv(toUnits(a) * toUnits(b), SCALE));
}

export function addDecimal(a: string, b: string): string {
  return fromUnits(toUnits(a) + toUnits(b));
}

export function subDecimal(a: string, b: string): string {
  return fromUnits(toUnits(a) - toUnits(b));
}

export function sumDecimal(values: Array<string | number | null | undefined>): string {
  return values.reduce<string>((sum, v) => addDecimal(sum, v == null || v === "" ? "0" : String(v)), "0");
}
