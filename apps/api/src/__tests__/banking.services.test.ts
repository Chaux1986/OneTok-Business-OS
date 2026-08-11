import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";
import { BankAccountService } from "../modules/banking/services/bank-account.service.js";
import { BankTransferService } from "../modules/banking/services/bank-transfer.service.js";
import { BankStatementService } from "../modules/banking/services/bank-statement.service.js";
import { ReconciliationService } from "../modules/banking/services/reconciliation.service.js";
import { PettyCashService } from "../modules/banking/services/petty-cash.service.js";
import { PaymentScheduleService } from "../modules/banking/services/payment-schedule.service.js";
import { EftPaymentService } from "../modules/banking/services/eft-payment.service.js";
import { CashbookService } from "../modules/banking/services/cashbook.service.js";
import {
  UpdateBankAccountDto,
  CreateBankAccountDto,
  CreateBankTransactionDto,
} from "../modules/banking/dto/bank.dto.js";
import { CreateBankTransferDto } from "../modules/banking/dto/bank-transfer.dto.js";
import {
  UpdateBankStatementDto,
  ImportBankStatementLinesDto,
} from "../modules/banking/dto/bank-statement.dto.js";
import { UpdateBankRuleDto } from "../modules/banking/dto/bank-rule.dto.js";
import { ToggleMatchDto } from "../modules/banking/dto/reconciliation.dto.js";
import { UpdatePettyCashFundDto } from "../modules/banking/dto/petty-cash.dto.js";
import { UpdatePaymentScheduleDto } from "../modules/banking/dto/payment-schedule.dto.js";
import { UpdateEftPaymentDto } from "../modules/banking/dto/eft-payment.dto.js";
import { UpdateCashbookEntryDto } from "../modules/banking/dto/cashbook.dto.js";
const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const ACCOUNT = "11111111-1111-4111-8111-111111111111";
const OTHER_ACCOUNT = "22222222-2222-4222-8222-222222222222";
const FUND = "33333333-3333-4333-8333-333333333333";
const OTHER_FUND = "44444444-4444-4444-8444-444444444444";
const STATEMENT = "55555555-5555-4555-8555-555555555555";
const OTHER_STATEMENT = "66666666-6666-4666-8666-666666666666";
const SCHEDULE = "77777777-7777-4777-8777-777777777777";
const EFT = "88888888-8888-4888-8888-888888888888";
const TX = "99999999-9999-4999-8999-999999999999";
const TX2 = "9a9a9a9a-9a9a-4a9a-8a9a-9a9a9a9a9a9a";
const REC = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ENTRY = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const USER = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const TRANSFER = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
describe("Update DTO whitelists (mass-assignment)", () => {
  test("bank account update rejects companyId/currentBalance", () => {
    expect(() =>
      UpdateBankAccountDto.parse({
        companyId: OTHER_COMPANY,
        currentBalance: "9999",
        name: "renamed",
      }),
    ).toThrow();
  });
  test("bank statement update rejects companyId", () => {
    expect(() =>
      UpdateBankStatementDto.parse({ companyId: OTHER_COMPANY, endingBalance: "5" }),
    ).toThrow();
  });
  test("bank rule update rejects companyId", () => {
    expect(() => UpdateBankRuleDto.parse({ companyId: OTHER_COMPANY, name: "renamed" })).toThrow();
  });
  test("petty cash fund update rejects companyId", () => {
    expect(() =>
      UpdatePettyCashFundDto.parse({ companyId: OTHER_COMPANY, name: "renamed" }),
    ).toThrow();
  });
  test("payment schedule update rejects companyId", () => {
    expect(() =>
      UpdatePaymentScheduleDto.parse({ companyId: OTHER_COMPANY, amount: "5" }),
    ).toThrow();
  });
  test("eft payment update rejects companyId", () => {
    expect(() => UpdateEftPaymentDto.parse({ companyId: OTHER_COMPANY, amount: "5" })).toThrow();
  });
  test("cashbook entry update rejects companyId", () => {
    expect(() => UpdateCashbookEntryDto.parse({ companyId: OTHER_COMPANY, amount: "5" })).toThrow();
  });
  test("strict schemas reject unknown keys", () => {
    expect(() => UpdateBankAccountDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateBankStatementDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateBankRuleDto.parse({ id: "x" })).toThrow();
    expect(() => UpdatePettyCashFundDto.parse({ id: "x" })).toThrow();
    expect(() => UpdatePaymentScheduleDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateEftPaymentDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateCashbookEntryDto.parse({ id: "x" })).toThrow();
  });
});
describe("input validation", () => {
  test("bank account create rejects non-numeric money fields", () => {
    expect(() =>
      CreateBankAccountDto.parse({
        code: "ACC-1",
        name: "Main",
        bankName: "B",
        openingBalance: "abc",
      }),
    ).toThrow();
    expect(() =>
      CreateBankAccountDto.parse({
        code: "ACC-1",
        name: "Main",
        bankName: "B",
        openingBalance: "10.12345",
      }),
    ).toThrow();
  });
  test("bank transaction create rejects a non-numeric amount", () => {
    expect(() =>
      CreateBankTransactionDto.parse({
        bankAccountId: ACCOUNT,
        date: "2026-01-01",
        type: "deposit",
        amount: "abc",
      }),
    ).toThrow();
  });
  test("bank transaction create rejects a numeric (non-string) amount", () => {
    expect(() =>
      CreateBankTransactionDto.parse({
        bankAccountId: ACCOUNT,
        date: "2026-01-01",
        type: "deposit",
        amount: 125.5,
      }),
    ).toThrow();
  });
  test("bank transaction create rejects a missing date", () => {
    expect(() =>
      CreateBankTransactionDto.parse({
        bankAccountId: ACCOUNT,
        type: "deposit",
        amount: "125.5000",
      }),
    ).toThrow();
  });
  test("bank transaction create accepts a string amount and date", () => {
    expect(
      CreateBankTransactionDto.parse({
        bankAccountId: ACCOUNT,
        date: "2026-01-01",
        type: "deposit",
        amount: "125.5000",
      }).amount,
    ).toBe("125.5000");
  });
  test("bank transfer rejects source equal to destination", () => {
    expect(() =>
      CreateBankTransferDto.parse({
        fromBankAccountId: ACCOUNT,
        toBankAccountId: ACCOUNT,
        date: "2026-01-01",
        amount: "10.0000",
      }),
    ).toThrow();
  });
  test("bank transfer rejects a non-numeric amount", () => {
    expect(() =>
      CreateBankTransferDto.parse({
        fromBankAccountId: ACCOUNT,
        toBankAccountId: OTHER_ACCOUNT,
        date: "2026-01-01",
        amount: "-5",
      }),
    ).toThrow();
  });
  test("import statement lines rejects an empty array", () => {
    expect(() => ImportBankStatementLinesDto.parse([])).toThrow();
  });
  test("toggle match rejects a non-uuid entry", () => {
    expect(() => ToggleMatchDto.parse({ entryId: "not-a-uuid" })).toThrow();
  });
});
describe("bank transaction money math", () => {
  function accountService(currentBalance: string, captured: Array<{ newBalance: string }>) {
    const accountRepo = {
      findById: async () => ({ id: ACCOUNT, companyId: COMPANY, currentBalance }),
      createTransactionAndUpdateBalance: async (
        _companyId: string,
        _id: string,
        _tx: unknown,
        newBalance: string,
      ) => {
        captured.push({ newBalance });
        return { id: TX };
      },
    };
    const txRepo = { getNextNumber: async () => "BT-000001" };
    return new BankAccountService(accountRepo as never, txRepo as never, {} as never);
  }
  test("deposit adds to the running balance with decimal math", async () => {
    const captured: Array<{ newBalance: string }> = [];
    const svc = accountService("100.0000", captured);
    await svc.createTransaction({
      bankAccountId: ACCOUNT,
      date: "2026-01-05",
      type: "deposit",
      description: "Sales",
      amount: "25.5000",
      companyId: COMPANY,
    });
    expect(captured[0].newBalance).toBe("125.5000");
  });
  test("withdrawal subtracts from the running balance with decimal math", async () => {
    const captured: Array<{ newBalance: string }> = [];
    const svc = accountService("100.0000", captured);
    await svc.createTransaction({
      bankAccountId: ACCOUNT,
      date: "2026-01-05",
      type: "withdrawal",
      description: "Rent",
      amount: "25.5000",
      companyId: COMPANY,
    });
    expect(captured[0].newBalance).toBe("74.5000");
  });
});
describe("tenant scoping of banking entities", () => {
  test("bank account getById rejects an account from another tenant", async () => {
    const svc = new BankAccountService(
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
      {} as never,
      {} as never,
    );
    await expect(svc.getById(ACCOUNT, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("bank account update rejects an account from another tenant", async () => {
    const svc = new BankAccountService(
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
      {} as never,
      {} as never,
    );
    await expect(svc.update(ACCOUNT, { name: "renamed" }, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("bank account createTransaction rejects an account from another tenant", async () => {
    const svc = new BankAccountService(
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
      {} as never,
      {} as never,
    );
    await expect(
      svc.createTransaction({
        bankAccountId: ACCOUNT,
        date: "2026-01-05",
        type: "deposit",
        amount: "10.0000",
        companyId: COMPANY,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("bank account delete removes dependent transfers before the account", async () => {
    const calls: string[] = [];
    const svc = new BankAccountService(
      {
        findById: async () => ({ id: ACCOUNT, companyId: COMPANY }),
        delete: async () => {
          calls.push("account");
        },
      } as never,
      {} as never,
      {
        deleteByBankAccountId: async (bankAccountId: string) => {
          calls.push(`transfers:${bankAccountId}`);
        },
      } as never,
    );
    await svc.delete(ACCOUNT, COMPANY);
    expect(calls).toEqual(["transfers:" + ACCOUNT, "account"]);
  });
  test("bank account delete rejects an account from another tenant", async () => {
    const svc = new BankAccountService(
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
      {} as never,
      {
        deleteByBankAccountId: async () => {
          throw new Error("should not be called");
        },
      } as never,
    );
    await expect(svc.delete(ACCOUNT, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("bank transfer create rejects a source account from another tenant", async () => {
    const accountRepo = {
      findById: async (id: string) =>
        id === ACCOUNT
          ? { id: ACCOUNT, companyId: OTHER_COMPANY }
          : { id: OTHER_ACCOUNT, companyId: COMPANY },
    };
    const svc = new BankTransferService(
      { getNextNumber: async () => "TRF-000001", create: async () => ({}) as never } as never,
      accountRepo as never,
    );
    await expect(
      svc.create({
        fromBankAccountId: ACCOUNT,
        toBankAccountId: OTHER_ACCOUNT,
        date: "2026-01-05",
        amount: "50.0000",
        companyId: COMPANY,
        createdBy: USER,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("bank transfer create rejects a destination account from another tenant", async () => {
    const accountRepo = {
      findById: async (id: string) =>
        id === ACCOUNT
          ? { id: ACCOUNT, companyId: COMPANY }
          : { id: OTHER_ACCOUNT, companyId: OTHER_COMPANY },
    };
    const svc = new BankTransferService(
      { getNextNumber: async () => "TRF-000001", create: async () => ({}) as never } as never,
      accountRepo as never,
    );
    await expect(
      svc.create({
        fromBankAccountId: ACCOUNT,
        toBankAccountId: OTHER_ACCOUNT,
        date: "2026-01-05",
        amount: "50.0000",
        companyId: COMPANY,
        createdBy: USER,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("bank statement upload rejects an account from another tenant", async () => {
    const svc = new BankStatementService(
      { create: async () => ({}) as never } as never,
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
    );
    await expect(
      svc.upload(
        {
          bankAccountId: ACCOUNT,
          statementDate: "2026-01-31",
          endingBalance: "100.0000",
          totalDeposits: "0",
          totalWithdrawals: "0",
        },
        COMPANY,
      ),
    ).rejects.toThrow(NotFoundError);
  });
  test("bank statement listLines rejects a statement from another company", async () => {
    const repo = { findById: async () => ({ id: STATEMENT, companyId: OTHER_COMPANY }) };
    const svc = new BankStatementService(repo as never, {} as never);
    await expect(svc.listLines(STATEMENT, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("bank statement importCsvLines rejects a statement from another company", async () => {
    const repo = { findById: async () => ({ id: STATEMENT, companyId: OTHER_COMPANY }) };
    const svc = new BankStatementService(repo as never, {} as never);
    await expect(
      svc.importCsvLines(STATEMENT, [{ date: "2026-01-05", debitAmount: "10.0000" }], COMPANY),
    ).rejects.toThrow(NotFoundError);
  });
  test("payment schedule create rejects a bank account from another tenant", async () => {
    const svc = new PaymentScheduleService(
      { create: async () => ({}) as never } as never,
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
    );
    await expect(
      svc.create({
        payeeType: "supplier",
        payeeName: "Acme",
        bankAccountId: ACCOUNT,
        amount: "50.0000",
        frequency: "monthly",
        nextDate: "2026-02-01",
        companyId: COMPANY,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("payment schedule update rejects a bank account from another tenant", async () => {
    const svc = new PaymentScheduleService(
      { findById: async () => ({ id: SCHEDULE, companyId: COMPANY }) } as never,
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
    );
    await expect(
      svc.update(SCHEDULE, { bankAccountId: ACCOUNT, amount: "50.0000" }, COMPANY),
    ).rejects.toThrow(NotFoundError);
  });
  test("eft payment create rejects a bank account from another tenant", async () => {
    const svc = new EftPaymentService(
      { create: async () => ({}) as never } as never,
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
    );
    await expect(
      svc.create({
        bankAccountId: ACCOUNT,
        payeeName: "Acme",
        payeeAccountNumber: "12345",
        amount: "50.0000",
        companyId: COMPANY,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("eft payment update rejects a bank account from another tenant", async () => {
    const svc = new EftPaymentService(
      { findById: async () => ({ id: EFT, companyId: COMPANY }) } as never,
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
    );
    await expect(
      svc.update(EFT, { bankAccountId: ACCOUNT, amount: "50.0000", companyId: COMPANY }),
    ).rejects.toThrow(NotFoundError);
  });
  test("eft payment generateFile rejects a payment from another company", async () => {
    const svc = new EftPaymentService(
      { findById: async () => ({ id: EFT, companyId: OTHER_COMPANY }) } as never,
      {} as never,
    );
    await expect(svc.generateFile(EFT, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("petty cash getFund rejects a fund from another tenant", async () => {
    const svc = new PettyCashService({
      findFundById: async () => ({ id: FUND, companyId: OTHER_COMPANY }),
    } as never);
    await expect(svc.getFund(FUND, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("petty cash createTransaction rejects a fund from another tenant", async () => {
    const svc = new PettyCashService({
      findFundById: async () => ({ id: FUND, companyId: OTHER_COMPANY }),
    } as never);
    await expect(
      svc.createTransaction({
        fundId: FUND,
        date: "2026-01-05",
        type: "withdrawal",
        amount: "10.0000",
        companyId: COMPANY,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("cashbook getById rejects an entry from another tenant", async () => {
    const svc = new CashbookService({
      findById: async () => ({ id: TX, companyId: OTHER_COMPANY }),
    } as never);
    await expect(svc.getById(TX, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("reconciliation start rejects an account from another tenant", async () => {
    const svc = new ReconciliationService(
      {} as never,
      { findById: async () => ({ id: ACCOUNT, companyId: OTHER_COMPANY }) } as never,
      {} as never,
    );
    await expect(
      svc.start({
        bankAccountId: ACCOUNT,
        statementDate: "2026-01-31",
        statementEndBalance: "100.0000",
        companyId: COMPANY,
      }),
    ).rejects.toThrow(NotFoundError);
  });
  test("reconciliation toggleMatch rejects a reconciliation from another company", async () => {
    const svc = new ReconciliationService(
      { findById: async () => ({ id: REC, companyId: OTHER_COMPANY, status: "draft" }) } as never,
      {} as never,
      {} as never,
    );
    await expect(svc.toggleMatch(REC, ENTRY, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("reconciliation complete rejects a non-draft reconciliation", async () => {
    const svc = new ReconciliationService(
      { findById: async () => ({ id: REC, companyId: COMPANY, status: "reconciled" }) } as never,
      {} as never,
      {} as never,
    );
    await expect(svc.complete(REC, COMPANY)).rejects.toThrow(BadRequestError);
  });
  test("bank transfer delete rejects a transfer from another company", async () => {
    const svc = new BankTransferService(
      {
        findById: async () => ({ id: TRANSFER, companyId: OTHER_COMPANY }),
        delete: async () => {
          throw new Error("should not be called");
        },
      } as never,
      {} as never,
    );
    await expect(svc.delete(TRANSFER, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("reconciliation delete rejects a reconciliation from another company", async () => {
    const svc = new ReconciliationService(
      {
        findById: async () => ({ id: REC, companyId: OTHER_COMPANY, status: "draft" }),
        delete: async () => {
          throw new Error("should not be called");
        },
      } as never,
      {} as never,
      {} as never,
    );
    await expect(svc.delete(REC, COMPANY)).rejects.toThrow(NotFoundError);
  });
  test("reconciliation delete rejects a completed reconciliation", async () => {
    const svc = new ReconciliationService(
      {
        findById: async () => ({ id: REC, companyId: COMPANY, status: "reconciled" }),
        delete: async () => {
          throw new Error("should not be called");
        },
      } as never,
      {} as never,
      {} as never,
    );
    await expect(svc.delete(REC, COMPANY)).rejects.toThrow(BadRequestError);
  });
});
describe("bank transfer behavior", () => {
  test("create numbers the transfer and writes through with a Date", async () => {
    const created: Array<Record<string, unknown>> = [];
    const accountRepo = { findById: async () => ({ id: ACCOUNT, companyId: COMPANY }) };
    const repo = {
      getNextNumber: async () => "TRF-000001",
      create: async (data: unknown) => {
        created.push(data as Record<string, unknown>);
        return data;
      },
    };
    const svc = new BankTransferService(repo as never, accountRepo as never);
    const result = await svc.create({
      fromBankAccountId: ACCOUNT,
      toBankAccountId: OTHER_ACCOUNT,
      date: "2026-01-05",
      amount: "50.0000",
      reference: "R-1",
      companyId: COMPANY,
      createdBy: USER,
    });
    expect(created[0].number).toBe("TRF-000001");
    expect(created[0].amount).toBe("50.0000");
    expect(created[0].date).toBeInstanceOf(Date);
    expect(created[0].createdBy).toBe(USER);
    expect(result).toBeTruthy();
  });
  test("delete removes the transfer for the owning company", async () => {
    let deleted = "";
    const svc = new BankTransferService(
      {
        findById: async () => ({ id: TRANSFER, companyId: COMPANY }),
        delete: async (id: string) => {
          deleted = id;
        },
      } as never,
      {} as never,
    );
    await svc.delete(TRANSFER, COMPANY);
    expect(deleted).toBe(TRANSFER);
  });
});
describe("bank statement behavior", () => {
  test("upload tenant-checks the account and writes the company id", async () => {
    const created: Array<Record<string, unknown>> = [];
    const repo = {
      create: async (data: unknown) => {
        created.push(data as Record<string, unknown>);
        return data;
      },
    };
    const accountRepo = { findById: async () => ({ id: ACCOUNT, companyId: COMPANY }) };
    const svc = new BankStatementService(repo as never, accountRepo as never);
    await svc.upload(
      {
        bankAccountId: ACCOUNT,
        statementDate: "2026-01-31",
        endingBalance: "100.0000",
        totalDeposits: "0",
        totalWithdrawals: "0",
      },
      COMPANY,
      USER,
    );
    expect(created[0].companyId).toBe(COMPANY);
    expect(created[0].statementDate).toBeInstanceOf(Date);
    expect(created[0].uploadedBy).toBe(USER);
  });
  test("importCsvLines creates one line per row", async () => {
    const lines: string[] = [];
    const repo = {
      findById: async () => ({ id: STATEMENT, companyId: COMPANY }),
      createLine: async (data: { date: Date; debitAmount: string }) => {
        lines.push(`${data.debitAmount}:${data.date.toISOString()}`);
        return data;
      },
    };
    const svc = new BankStatementService(repo as never, {} as never);
    const result = await svc.importCsvLines(
      STATEMENT,
      [
        { date: "2026-01-05", debitAmount: "10.0000" },
        { date: "2026-01-06", debitAmount: "20.0000" },
      ],
      COMPANY,
    );
    expect(result.length).toBe(2);
    expect(lines.length).toBe(2);
  });
  test("update maps only the supplied fields", async () => {
    const updated: Array<Record<string, unknown>> = [];
    const repo = {
      findById: async () => ({ id: STATEMENT, companyId: COMPANY }),
      update: async (id: string, data: unknown) => {
        updated.push(data as Record<string, unknown>);
        return data;
      },
    };
    const svc = new BankStatementService(repo as never, {} as never);
    const body = UpdateBankStatementDto.parse({ endingBalance: "150.0000", fileName: "stmt.csv" });
    await svc.update(STATEMENT, body, COMPANY);
    expect(updated[0].endingBalance).toBe("150.0000");
    expect(updated[0].fileName).toBe("stmt.csv");
    expect(updated[0].statementDate).toBeUndefined();
  });
});
describe("payment schedule behavior", () => {
  test("create defaults status and totalPaid", async () => {
    const created: Array<Record<string, unknown>> = [];
    const repo = {
      create: async (data: unknown) => {
        created.push(data as Record<string, unknown>);
        return data;
      },
    };
    const svc = new PaymentScheduleService(repo as never, {} as never);
    await svc.create({
      payeeType: "supplier",
      payeeName: "Acme",
      amount: "50.0000",
      frequency: "monthly",
      nextDate: "2026-02-01",
      companyId: COMPANY,
    });
    expect(created[0].status).toBe("active");
    expect(created[0].totalPaid).toBe("0");
  });
  test("markPaid adds the amount to totalPaid and advances a weekly date", async () => {
    const updated: Array<Record<string, unknown>> = [];
    const repo = {
      findById: async () => ({
        id: SCHEDULE,
        companyId: COMPANY,
        totalPaid: "100.0000",
        amount: "50.0000",
        nextDate: "2026-01-01",
        frequency: "weekly",
      }),
      update: async (id: string, data: unknown) => {
        updated.push(data as Record<string, unknown>);
        return data;
      },
    };
    const svc = new PaymentScheduleService(repo as never, {} as never);
    await svc.markPaid(SCHEDULE, COMPANY);
    expect(updated[0].totalPaid).toBe("150.0000");
    expect(updated[0].nextDate).toBe("2026-01-08");
  });
});
describe("eft payment behavior", () => {
  test("generateFile flags the payment and returns file content", async () => {
    const updated: Array<Record<string, unknown>> = [];
    const repo = {
      findById: async () => ({
        id: EFT,
        companyId: COMPANY,
        payeeName: "ACME Stores",
        payeeBankCode: "001",
        payeeAccountNumber: "12345",
        amount: "10.0000",
        reference: "INV-1",
      }),
      update: async (id: string, data: unknown) => {
        updated.push(data as Record<string, unknown>);
        return data;
      },
    };
    const svc = new EftPaymentService(repo as never, {} as never);
    const result = await svc.generateFile(EFT, COMPANY);
    expect(updated[0].status).toBe("file_generated");
    expect(updated[0].fileGenerated).toBe(true);
    expect(result.fileName).toMatch(/^EFT_ACME_Stores_\d{8}\.txt$/);
    expect(result.content).toContain("Amount: 10.0000");
  });
});
describe("petty cash money math", () => {
  test("top_up adds to the fund balance", async () => {
    const captured: Array<{ newBalance: string }> = [];
    const repo = {
      findFundById: async () => ({ id: FUND, companyId: COMPANY, currentBalance: "50.0000" }),
      createTransactionAndUpdateBalance: async (
        _fundId: string,
        _companyId: string,
        _tx: unknown,
        newBalance: string,
      ) => {
        captured.push({ newBalance });
        return { id: TX };
      },
    };
    const svc = new PettyCashService(repo as never);
    await svc.createTransaction({
      fundId: FUND,
      date: "2026-01-05",
      type: "top_up",
      amount: "10.0000",
      companyId: COMPANY,
    });
    expect(captured[0].newBalance).toBe("60.0000");
  });
  test("withdrawal subtracts from the fund balance", async () => {
    const captured: Array<{ newBalance: string }> = [];
    const repo = {
      findFundById: async () => ({ id: FUND, companyId: COMPANY, currentBalance: "50.0000" }),
      createTransactionAndUpdateBalance: async (
        _fundId: string,
        _companyId: string,
        _tx: unknown,
        newBalance: string,
      ) => {
        captured.push({ newBalance });
        return { id: TX };
      },
    };
    const svc = new PettyCashService(repo as never);
    await svc.createTransaction({
      fundId: FUND,
      date: "2026-01-05",
      type: "withdrawal",
      amount: "10.0000",
      companyId: COMPANY,
    });
    expect(captured[0].newBalance).toBe("40.0000");
  });
});
describe("cashbook behavior", () => {
  test("update maps date and amount with explicit fields", async () => {
    const updated: Array<Record<string, unknown>> = [];
    const repo = {
      findById: async () => ({ id: TX, companyId: COMPANY }),
      update: async (id: string, data: unknown) => {
        updated.push(data as Record<string, unknown>);
        return data;
      },
    };
    const svc = new CashbookService(repo as never);
    const body = UpdateCashbookEntryDto.parse({ amount: "20.0000", description: "Updated" });
    await svc.update(TX, { ...body, companyId: COMPANY });
    expect(updated[0].amount).toBe("20.0000");
    expect(updated[0].description).toBe("Updated");
    expect(updated[0].date).toBeUndefined();
  });
});
describe("reconciliation behavior", () => {
  test("start computes the difference and creates entries for unmatched transactions", async () => {
    const entryBatches: Array<Array<Record<string, unknown>>> = [];
    const rec = {
      id: REC,
      companyId: COMPANY,
      bankAccountId: ACCOUNT,
      number: "REC-000001",
      status: "draft",
      statementEndBalance: "1050.0000",
      calculatedBalance: "1000.0000",
      difference: "50.0000",
      name: "Main",
      accountNumber: "123",
    };
    const repo = {
      findByBankAccountId: async () => [] as never,
      getNextNumber: async () => "REC-000001",
      create: async () => rec,
      findUnmatchedByBankAccount: async () => [{ id: TX }],
      createEntries: async (entries: unknown[]) => {
        entryBatches.push(entries as Array<Record<string, unknown>>);
        return entries;
      },
      findById: async () => rec,
      findEntriesByReconciliationId: async () => [{ id: ENTRY, bankTransactionId: TX }],
    };
    const accountRepo = {
      findById: async () => ({
        id: ACCOUNT,
        companyId: COMPANY,
        currentBalance: "1000.0000",
        name: "Main",
        accountNumber: "123",
      }),
    };
    const txRepo = { findById: async () => ({ id: TX }) };
    const svc = new ReconciliationService(repo as never, accountRepo as never, txRepo as never);
    const result = await svc.start({
      bankAccountId: ACCOUNT,
      statementDate: "2026-01-31",
      statementEndBalance: "1050.0000",
      companyId: COMPANY,
    });
    expect(entryBatches[0]).toEqual([{ reconciliationId: REC, bankTransactionId: TX }]);
    expect(result.difference).toBe("50.0000");
    expect(result.entries.length).toBe(1);
  });
  test("toggleMatch flips the entry and recalculates the balance", async () => {
    const entries = [{ id: ENTRY, bankTransactionId: TX, matched: false }];
    const updates: Array<Record<string, unknown>> = [];
    const repo = {
      findById: async () => ({
        id: REC,
        companyId: COMPANY,
        bankAccountId: ACCOUNT,
        status: "draft",
        statementEndBalance: "1100.0000",
      }),
      findEntriesByReconciliationId: async () => entries,
      updateEntry: async (id: string, data: { matched: boolean }) => {
        entries[0].matched = data.matched;
        return entries[0];
      },
      update: async (id: string, data: unknown) => {
        updates.push(data as Record<string, unknown>);
        return data;
      },
    };
    const accountRepo = { findById: async () => ({ id: ACCOUNT, openingBalance: "1000.0000" }) };
    const txRepo = {
      findById: async () => ({ id: TX }),
      findByBankAccountId: async () => [{ id: TX, type: "deposit", amount: "100.0000" }],
    };
    const svc = new ReconciliationService(repo as never, accountRepo as never, txRepo as never);
    await svc.toggleMatch(REC, ENTRY, COMPANY);
    expect(entries[0].matched).toBe(true);
    expect(updates[0].calculatedBalance).toBe("1100.0000");
    expect(updates[0].difference).toBe("0.0000");
  });
  test("complete reconciles the matched transactions", async () => {
    const rec = {
      id: REC,
      companyId: COMPANY,
      bankAccountId: ACCOUNT,
      status: "draft",
      statementEndBalance: "1100.0000",
    };
    const txUpdates: Array<Record<string, unknown>> = [];
    const recUpdates: Array<Record<string, unknown>> = [];
    const repo = {
      findById: async () => rec,
      findEntriesByReconciliationId: async () => [
        { id: ENTRY, bankTransactionId: TX, matched: true },
      ],
      update: async (id: string, data: unknown) => {
        recUpdates.push(data as Record<string, unknown>);
        Object.assign(rec, data);
        return rec;
      },
    };
    const accountRepo = {
      findById: async () => ({ id: ACCOUNT, name: "Main", accountNumber: "123" }),
    };
    const txRepo = {
      update: async (id: string, data: unknown) => {
        txUpdates.push(data as Record<string, unknown>);
        return data;
      },
      findById: async () => ({ id: TX }),
    };
    const svc = new ReconciliationService(repo as never, accountRepo as never, txRepo as never);
    const result = await svc.complete(REC, COMPANY);
    expect(txUpdates.length).toBe(1);
    expect(txUpdates[0].reconciled).toBe(true);
    expect(recUpdates[0].status).toBe("reconciled");
    expect(result.status).toBe("reconciled");
  });
  test("autoMatch matches a transaction against a statement line by reference", async () => {
    const entries = [{ id: ENTRY, bankTransactionId: TX, matched: false }];
    const repo = {
      findById: async () => ({
        id: REC,
        companyId: COMPANY,
        bankAccountId: ACCOUNT,
        status: "draft",
        statementEndBalance: "1100.0000",
      }),
      findEntriesByReconciliationId: async () => entries,
      updateEntry: async (id: string, data: { matched: boolean }) => {
        entries[0].matched = data.matched;
        return entries[0];
      },
      update: async () => ({}) as never,
    };
    const accountRepo = { findById: async () => ({ id: ACCOUNT, openingBalance: "1000.0000" }) };
    const txRepo = {
      findByBankAccountId: async () => [
        { id: TX, amount: "100.0000", reference: "REF-1", description: "Payment" },
      ],
    };
    const stmtRepo = {
      findLinesByCompanyId: async () => [
        {
          id: "line-1",
          debitAmount: "100.0000",
          creditAmount: "0.0000",
          reference: "REF-1",
          description: "",
        },
      ],
    };
    const svc = new ReconciliationService(
      repo as never,
      accountRepo as never,
      txRepo as never,
      stmtRepo as never,
    );
    const result = await svc.autoMatch(REC, COMPANY);
    expect(result).toEqual({ matched: 1, unmatched: 0, total: 1 });
    expect(entries[0].matched).toBe(true);
  });
  test("autoMatch falls back to a matching reference among transactions", async () => {
    const entries = [{ id: ENTRY, bankTransactionId: TX, matched: false }];
    const repo = {
      findById: async () => ({
        id: REC,
        companyId: COMPANY,
        bankAccountId: ACCOUNT,
        status: "draft",
        statementEndBalance: "1100.0000",
      }),
      findEntriesByReconciliationId: async () => entries,
      updateEntry: async (id: string, data: { matched: boolean }) => {
        entries[0].matched = data.matched;
        return entries[0];
      },
      update: async () => ({}) as never,
    };
    const accountRepo = { findById: async () => ({ id: ACCOUNT, openingBalance: "1000.0000" }) };
    const txRepo = {
      findByBankAccountId: async () => [
        { id: TX, amount: "100.0000", reference: "REF-1", description: "Payment" },
        { id: TX2, amount: "200.0000", reference: "REF-1", description: "Another" },
      ],
    };
    const svc = new ReconciliationService(repo as never, accountRepo as never, txRepo as never);
    const result = await svc.autoMatch(REC, COMPANY);
    expect(result).toEqual({ matched: 1, unmatched: 0, total: 1 });
  });
  test("delete removes a draft reconciliation", async () => {
    let deleted = "";
    const svc = new ReconciliationService(
      {
        findById: async () => ({ id: REC, companyId: COMPANY, status: "draft" }),
        delete: async (id: string) => {
          deleted = id;
        },
      } as never,
      {} as never,
      {} as never,
    );
    await svc.delete(REC, COMPANY);
    expect(deleted).toBe(REC);
  });
});
