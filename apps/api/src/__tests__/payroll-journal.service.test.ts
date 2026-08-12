import { describe, expect, test } from "bun:test";
import { BadRequestError, ConflictError, NotFoundError } from "@onetok/shared";

import { PayrollJournalService } from "../modules/payroll/services/payroll-journal.service.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const USER = "u1";
const PAY_RUN = "pr1";

const payslips = [
  { id: "ps1", payRunId: PAY_RUN, grossPay: "5000.0000", tax: "550.0000", superannuation: "300.0000", totalDeductions: "300.0000", netPay: "4150.0000" },
  { id: "ps2", payRunId: PAY_RUN, grossPay: "10000.0000", tax: "1100.0000", superannuation: "0.0000", totalDeductions: "0.0000", netPay: "8900.0000" },
];

function makePayRunRepo(overrides: { journalEntryId?: string | null; companyId?: string } = {}) {
  let claimed: { id: string; journalEntryId: string } | null = null;
  return {
    findById: async () => ({ id: PAY_RUN, companyId: overrides.companyId ?? COMPANY, name: "Jan Pay", journalEntryId: overrides.journalEntryId ?? null }),
    withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    claimJournalEntry: async (id: string, journalEntryId: string, tx: unknown) => {
      claimed = { id, journalEntryId };
      return { id, journalEntryId };
    },
    claimed,
  };
}

function makePaySlipRepo(slips: Array<Record<string, unknown>> = payslips) {
  return {
    findByPayRunId: async () => slips,
  };
}

function makeAccountRepo(missingCodes: string[] = []) {
  return {
    findByCodeAndCompany: async (code: string, companyId: string) =>
      missingCodes.includes(code) ? null : { id: `acct-${code}`, code, companyId },
  };
}

function makePostingEngine() {
  const calls: Array<{ data: any; tx: unknown }> = [];
  return {
    calls,
    createAndPost: async (data: any, tx: unknown) => {
      calls.push({ data, tx });
      return { id: "je-payroll", ...data };
    },
  };
}

describe("PayrollJournalService", () => {
  test("post books salary expense, net pay, tax and super separately with balanced math", async () => {
    const payRunRepo = makePayRunRepo();
    const postingEngine = makePostingEngine();
    const svc = new PayrollJournalService(
      payRunRepo as never,
      makePaySlipRepo() as never,
      makeAccountRepo() as never,
      postingEngine as never,
    );

    const entry = await svc.post({ payRunId: PAY_RUN, journalDate: "2026-01-31", companyId: COMPANY, userId: USER });

    expect(entry.id).toBe("je-payroll");
    expect(postingEngine.calls).toHaveLength(1);
    const call = postingEngine.calls[0];
    expect(call.tx).toBe("tx");
    expect(call.data.companyId).toBe(COMPANY);
    expect(call.data.userId).toBe(USER);
    expect(call.data.type).toBe("payroll");
    expect(call.data.reference).toBe("Jan Pay");
    expect(call.data.description).toBe("Payroll posting for Jan Pay");

    const lines = call.data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-5000", debit: "15000.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-2100", debit: "0", credit: "13050.0000" }),
      expect.objectContaining({ accountId: "acct-2200", debit: "0", credit: "1650.0000" }),
      expect.objectContaining({ accountId: "acct-2300", debit: "0", credit: "300.0000" }),
    ]));
  });

  test("post omits tax/super lines when zero and still balances", async () => {
    const payRunRepo = makePayRunRepo();
    const postingEngine = makePostingEngine();
    const svc = new PayrollJournalService(
      payRunRepo as never,
      makePaySlipRepo([{ id: "ps1", payRunId: PAY_RUN, grossPay: "5000.0000", tax: "0.0000", superannuation: "0.0000", totalDeductions: "0.0000", netPay: "5000.0000" }]) as never,
      makeAccountRepo() as never,
      postingEngine as never,
    );

    await svc.post({ payRunId: PAY_RUN, journalDate: "2026-01-31", companyId: COMPANY, userId: USER });

    expect(postingEngine.calls[0].data.lines).toHaveLength(2);
  });

  test("post rejects a pay run already posted to the ledger", async () => {
    const payRunRepo = makePayRunRepo({ journalEntryId: "je-existing" });
    const postingEngine = makePostingEngine();
    const svc = new PayrollJournalService(
      payRunRepo as never,
      makePaySlipRepo() as never,
      makeAccountRepo() as never,
      postingEngine as never,
    );

    await expect(svc.post({ payRunId: PAY_RUN, journalDate: "2026-01-31", companyId: COMPANY, userId: USER })).rejects.toThrow(ConflictError);
    expect(postingEngine.calls).toHaveLength(0);
  });

  test("post rejects when a super payable account is missing", async () => {
    const payRunRepo = makePayRunRepo();
    const postingEngine = makePostingEngine();
    const svc = new PayrollJournalService(
      payRunRepo as never,
      makePaySlipRepo() as never,
      makeAccountRepo(["2300"]) as never,
      postingEngine as never,
    );

    await expect(svc.post({ payRunId: PAY_RUN, journalDate: "2026-01-31", companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
    expect(postingEngine.calls).toHaveLength(0);
  });

  test("post rejects a pay run with no calculated payslips", async () => {
    const payRunRepo = makePayRunRepo();
    const postingEngine = makePostingEngine();
    const svc = new PayrollJournalService(
      payRunRepo as never,
      makePaySlipRepo([{ id: "ps1", payRunId: PAY_RUN, grossPay: "0.0000", tax: "0.0000", superannuation: "0.0000", totalDeductions: "0.0000", netPay: "0.0000" }]) as never,
      makeAccountRepo() as never,
      postingEngine as never,
    );

    await expect(svc.post({ payRunId: PAY_RUN, journalDate: "2026-01-31", companyId: COMPANY, userId: USER })).rejects.toThrow(BadRequestError);
    expect(postingEngine.calls).toHaveLength(0);
  });

  test("post rejects a pay run from another company", async () => {
    const payRunRepo = makePayRunRepo({ companyId: OTHER_COMPANY });
    const svc = new PayrollJournalService(
      payRunRepo as never,
      makePaySlipRepo() as never,
      makeAccountRepo() as never,
      makePostingEngine() as never,
    );

    await expect(svc.post({ payRunId: PAY_RUN, journalDate: "2026-01-31", companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });
});
