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

export function divDecimal(a: string, b: string): string {
  const divisor = toUnits(b);
  if (divisor === 0n) throw new Error("Division by zero");
  return fromUnits(roundDiv(toUnits(a) * SCALE, divisor));
}

export function addDecimal(a: string, b: string): string {
  return fromUnits(toUnits(a) + toUnits(b));
}

export function gtDecimal(a: string, b: string): boolean {
  return toUnits(a) > toUnits(b);
}

export function gteDecimal(a: string, b: string): boolean {
  return toUnits(a) >= toUnits(b);
}

export function ltDecimal(a: string, b: string): boolean {
  return toUnits(a) < toUnits(b);
}

export function minDecimal(a: string, b: string): string {
  return toUnits(a) <= toUnits(b) ? a : b;
}

export function subDecimal(a: string, b: string): string {
  return fromUnits(toUnits(a) - toUnits(b));
}

export function negateDecimal(a: string): string {
  return fromUnits(-toUnits(a));
}

export function isPositive(a: string): boolean {
  return toUnits(a) > 0n;
}

export function absDecimal(a: string): string {
  return fromUnits(toUnits(a) < 0n ? -toUnits(a) : toUnits(a));
}

export function isZeroDecimal(a: string): boolean {
  return toUnits(a) === 0n;
}
