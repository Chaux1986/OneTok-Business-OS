import { describe, expect, test } from "bun:test";
import { calculatePNGTax, calculateSuperannuation } from "../modules/payroll/services/pay-run.service.js";

describe("payroll money math", () => {
  test("calculates PNG income tax per bracket with exact decimal math", () => {
    expect(calculatePNGTax("20000.0000")).toBe("0.0000");
    expect(calculatePNGTax("30000.0000")).toBe("2200.0000");
    expect(calculatePNGTax("50000.0000")).toBe("7800.0000");
    expect(calculatePNGTax("100000.0000")).toBe("24300.0000");
    expect(calculatePNGTax("150000.0000")).toBe("42400.0000");
  });

  test("calculates superannuation as 6% with exact decimal math", () => {
    expect(calculateSuperannuation("50000.0000")).toBe("3000.0000");
    expect(calculateSuperannuation("1.0000")).toBe("0.0600");
  });
});
