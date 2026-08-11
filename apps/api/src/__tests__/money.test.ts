import { describe, expect, test } from "bun:test";

import {
  addDecimal,
  subDecimal,
  negateDecimal,
  absDecimal,
  isZeroDecimal,
  mulDecimal,
  divDecimal,
  gtDecimal,
  gteDecimal,
  ltDecimal,
  minDecimal,
} from "../modules/accounting/money.js";

describe("money", () => {
  test("addDecimal has no floating point drift", () => {
    expect(addDecimal("0.1", "0.2")).toBe("0.3000");
    expect(addDecimal("0.0001", "0.0002")).toBe("0.0003");
  });

  test("addDecimal handles large values beyond Number precision", () => {
    expect(addDecimal("999999999999999.9999", "0.0001")).toBe("1000000000000000.0000");
  });

  test("addDecimal normalizes extra fractional digits", () => {
    expect(addDecimal("1.123456", "0")).toBe("1.1234");
  });

  test("subDecimal subtracts correctly", () => {
    expect(subDecimal("100.0000", "0.0001")).toBe("99.9999");
  });

  test("negateDecimal flips the sign", () => {
    expect(negateDecimal("100.00")).toBe("-100.0000");
    expect(negateDecimal("-100.00")).toBe("100.0000");
  });

  test("absDecimal returns the magnitude", () => {
    expect(absDecimal("-42.0001")).toBe("42.0001");
    expect(absDecimal("42.0001")).toBe("42.0001");
  });

  test("isZeroDecimal detects zero", () => {
    expect(isZeroDecimal("0.0000")).toBe(true);
    expect(isZeroDecimal("0")).toBe(true);
    expect(isZeroDecimal("0.0001")).toBe(false);
  });

  test("mulDecimal multiplies at 4-decimal precision", () => {
    expect(mulDecimal("100.0000", "0.1000")).toBe("10.0000");
    expect(mulDecimal("0.3333", "3")).toBe("0.9999");
  });

  test("mulDecimal rounds half away from zero", () => {
    expect(mulDecimal("0.0001", "0.5")).toBe("0.0001");
    expect(mulDecimal("0.0001", "0.3")).toBe("0.0000");
    expect(mulDecimal("0.3333", "3.0001")).toBe("0.9999");
  });

  test("divDecimal divides at 4-decimal precision", () => {
    expect(divDecimal("10", "2")).toBe("5.0000");
    expect(divDecimal("10", "3")).toBe("3.3333");
    expect(divDecimal("10000", "3")).toBe("3333.3333");
  });

  test("divDecimal throws on division by zero", () => {
    expect(() => divDecimal("10", "0")).toThrow("Division by zero");
  });

  test("compare helpers order decimal strings", () => {
    expect(gtDecimal("2.0000", "1.9999")).toBe(true);
    expect(gtDecimal("2.0000", "2.0000")).toBe(false);
    expect(gteDecimal("2.0000", "2.0000")).toBe(true);
    expect(ltDecimal("1.9999", "2.0000")).toBe(true);
    expect(minDecimal("3.0000", "2.5000")).toBe("2.5000");
  });
});
