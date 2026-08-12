import { BadRequestError, ConflictError, NotFoundError } from "@onetok/shared";
import type { PayRunRepository, PaySlipRepository } from "../repositories/pay-run.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { JournalEntryRepository } from "../../accounting/repositories/journal-entry.repository.js";
import type { CreatePayrollJournalDtoType } from "../dto/payroll-journal.dto.js";
import { addDecimal, subDecimal, isZeroDecimal, isPositive } from "../../accounting/money.js";

const SALARY_EXPENSE_ACCOUNT_CODE = "5000";
const NET_PAY_LIABILITY_ACCOUNT_CODE = "2100";
const TAX_PAYABLE_ACCOUNT_CODE = "2200";
const SUPER_PAYABLE_ACCOUNT_CODE = "2300";

export class PayrollJournalService {
  constructor(
    private readonly payRunRepo: PayRunRepository,
    private readonly paySlipRepo: PaySlipRepository,
    private readonly accountRepo: AccountRepository,
    private readonly postingEngine: PostingEngineService,
    private readonly journalEntryRepo?: JournalEntryRepository,
  ) {}

  async post(dto: CreatePayrollJournalDtoType & { companyId: string; userId: string }) {
    const payRun = await this.payRunRepo.findById(dto.payRunId);
    if (!payRun) throw new NotFoundError("Pay run not found");
    if (payRun.companyId !== dto.companyId) throw new NotFoundError("Pay run not found");

    const payslips = await this.paySlipRepo.findByPayRunId(dto.payRunId);

    let totalGross = "0";
    let totalTax = "0";
    let totalSuper = "0";
    let totalNet = "0";

    for (const ps of payslips) {
      if (ps.voidedAt) continue;
      totalGross = addDecimal(totalGross, ps.grossPay || "0");
      totalTax = addDecimal(totalTax, ps.tax || "0");
      totalSuper = addDecimal(totalSuper, ps.superannuation || "0");
      totalNet = addDecimal(totalNet, ps.netPay || "0");
    }

    if (!isPositive(totalGross)) throw new BadRequestError("Pay run has no calculated payslips to post");

    const description = dto.description || `Payroll posting for ${payRun.name}`;

    return this.payRunRepo.withTransaction(async (tx) => {
      const current = await this.payRunRepo.findById(dto.payRunId, tx);
      if (!current) throw new NotFoundError("Pay run not found");
      if (current.voidedAt) throw new BadRequestError("Cannot post a voided pay run");
      if (current.journalEntryId) {
        throw new ConflictError("Pay run has already been posted to the general ledger");
      }

      const salaryExpenseAccount = await this.accountRepo.findByCodeAndCompany(SALARY_EXPENSE_ACCOUNT_CODE, dto.companyId, tx);
      const netPayLiabilityAccount = await this.accountRepo.findByCodeAndCompany(NET_PAY_LIABILITY_ACCOUNT_CODE, dto.companyId, tx);
      const taxPayableAccount = await this.accountRepo.findByCodeAndCompany(TAX_PAYABLE_ACCOUNT_CODE, dto.companyId, tx);
      const superPayableAccount = await this.accountRepo.findByCodeAndCompany(SUPER_PAYABLE_ACCOUNT_CODE, dto.companyId, tx);

      if (!salaryExpenseAccount) {
        throw new NotFoundError(`Salary expense account (${SALARY_EXPENSE_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting payroll.`);
      }
      if (!netPayLiabilityAccount) {
        throw new NotFoundError(`Net pay liability account (${NET_PAY_LIABILITY_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting payroll.`);
      }

      const lines: { accountId: string; debit: string; credit: string; description?: string }[] = [];

      const netPayCredit = totalNet;
      const taxCredit = totalTax;
      const superCredit = totalSuper;
      const expenseDebit = addDecimal(addDecimal(netPayCredit, taxCredit), superCredit);

      lines.push({ accountId: salaryExpenseAccount.id, debit: expenseDebit, credit: "0", description: "Salary Expense" });
      lines.push({ accountId: netPayLiabilityAccount.id, debit: "0", credit: netPayCredit, description: "Net Pay Liability" });

      if (!isZeroDecimal(taxCredit)) {
        if (!taxPayableAccount) {
          throw new NotFoundError(`Tax payable account (${TAX_PAYABLE_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting payroll.`);
        }
        lines.push({ accountId: taxPayableAccount.id, debit: "0", credit: taxCredit, description: "PAYG/Tax Payable" });
      }

      if (!isZeroDecimal(superCredit)) {
        if (!superPayableAccount) {
          throw new NotFoundError(`Superannuation payable account (${SUPER_PAYABLE_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting payroll.`);
        }
        lines.push({ accountId: superPayableAccount.id, debit: "0", credit: superCredit, description: "Superannuation Payable" });
      }

      const entry = await this.postingEngine.createAndPost({
        companyId: dto.companyId,
        userId: dto.userId,
        date: dto.journalDate,
        type: "payroll",
        description,
        reference: payRun.name,
        lines,
      }, tx);

      const claimed = await this.payRunRepo.claimJournalEntry(dto.payRunId, entry.id, tx);
      if (!claimed) {
        throw new ConflictError("Pay run has already been posted to the general ledger");
      }

      return entry;
    });
  }

  async recap(payRunId: string, companyId: string) {
    const payRun = await this.payRunRepo.findById(payRunId);
    if (!payRun || payRun.companyId !== companyId) throw new NotFoundError("Pay run not found");

    if (payRun.voidedAt) {
      return {
        payRunId,
        number: payRun.number,
        status: "voided",
        posted: false,
        recomputed: null,
        journal: null,
        matches: false,
        issues: ["Pay run has been voided"],
      };
    }

    const payslips = await this.paySlipRepo.findByPayRunId(payRunId);

    let totalGross = "0";
    let totalTax = "0";
    let totalSuper = "0";
    let totalNet = "0";

    for (const ps of payslips) {
      if (ps.voidedAt) continue;
      totalGross = addDecimal(totalGross, ps.grossPay || "0");
      totalTax = addDecimal(totalTax, ps.tax || "0");
      totalSuper = addDecimal(totalSuper, ps.superannuation || "0");
      totalNet = addDecimal(totalNet, ps.netPay || "0");
    }

    const recomputed = {
      gross: totalGross,
      tax: totalTax,
      superannuation: totalSuper,
      net: totalNet,
      expense: addDecimal(addDecimal(totalNet, totalTax), totalSuper),
    };

    const journalEntryRepo = this.journalEntryRepo;

    if (!payRun.journalEntryId) {
      return {
        payRunId,
        number: payRun.number,
        status: "not_posted",
        posted: false,
        recomputed,
        journal: null,
        matches: false,
        issues: ["Pay run has not been posted to the general ledger"],
      };
    }

    if (!journalEntryRepo) {
      return {
        payRunId,
        number: payRun.number,
        status: "broken",
        posted: false,
        recomputed,
        journal: null,
        matches: false,
        issues: ["Journal entry repository unavailable; cannot verify the posting"],
      };
    }

    const entry = await journalEntryRepo.findById(payRun.journalEntryId);
    if (!entry) {
      return {
        payRunId,
        number: payRun.number,
        status: "broken",
        posted: false,
        recomputed,
        journal: null,
        matches: false,
        issues: ["Referenced journal entry not found"],
      };
    }

    const lines = await journalEntryRepo.findLinesByEntryId(entry.id);
    const issues: string[] = [];

    if (entry.status !== "posted") {
      issues.push("Journal entry is not posted");
    }

    let totalDebit = "0";
    let totalCredit = "0";
    for (const line of lines) {
      totalDebit = addDecimal(totalDebit, String(line.debit));
      totalCredit = addDecimal(totalCredit, String(line.credit));
    }
    if (!isZeroDecimal(subDecimal(totalDebit, totalCredit))) {
      issues.push("Journal entry is unbalanced");
    }

    const lineForAccount = (accountId: string) => lines.find((l) => l.accountId === accountId);
    const amountOn = (accountId: string, side: "debit" | "credit") => {
      const line = lineForAccount(accountId);
      return line ? String(line[side]) : "0";
    };

    const salaryExpenseAccount = await this.accountRepo.findByCodeAndCompany(SALARY_EXPENSE_ACCOUNT_CODE, companyId);
    const netPayLiabilityAccount = await this.accountRepo.findByCodeAndCompany(NET_PAY_LIABILITY_ACCOUNT_CODE, companyId);
    const taxPayableAccount = await this.accountRepo.findByCodeAndCompany(TAX_PAYABLE_ACCOUNT_CODE, companyId);
    const superPayableAccount = await this.accountRepo.findByCodeAndCompany(SUPER_PAYABLE_ACCOUNT_CODE, companyId);

    if (!salaryExpenseAccount) {
      issues.push(`Salary expense account (${SALARY_EXPENSE_ACCOUNT_CODE}) is not configured`);
    } else if (!isZeroDecimal(subDecimal(amountOn(salaryExpenseAccount.id, "debit"), recomputed.expense))) {
      issues.push("Salary expense debit does not match payslip totals");
    }

    if (!netPayLiabilityAccount) {
      issues.push(`Net pay liability account (${NET_PAY_LIABILITY_ACCOUNT_CODE}) is not configured`);
    } else if (!isZeroDecimal(subDecimal(amountOn(netPayLiabilityAccount.id, "credit"), recomputed.net))) {
      issues.push("Net pay credit does not match payslip totals");
    }

    if (!isZeroDecimal(totalTax)) {
      if (!taxPayableAccount) {
        issues.push(`Tax payable account (${TAX_PAYABLE_ACCOUNT_CODE}) is not configured`);
      } else if (!isZeroDecimal(subDecimal(amountOn(taxPayableAccount.id, "credit"), totalTax))) {
        issues.push("Tax credit does not match payslip totals");
      }
    }

    if (!isZeroDecimal(totalSuper)) {
      if (!superPayableAccount) {
        issues.push(`Superannuation payable account (${SUPER_PAYABLE_ACCOUNT_CODE}) is not configured`);
      } else if (!isZeroDecimal(subDecimal(amountOn(superPayableAccount.id, "credit"), totalSuper))) {
        issues.push("Superannuation credit does not match payslip totals");
      }
    }

    return {
      payRunId,
      number: payRun.number,
      status: entry.status === "posted" ? "posted" : "broken",
      posted: entry.status === "posted",
      recomputed,
      journal: {
        id: entry.id,
        number: entry.number,
        date: entry.date,
        status: entry.status,
        reference: entry.reference,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          debit: String(l.debit),
          credit: String(l.credit),
          description: l.description,
        })),
      },
      matches: issues.length === 0,
      issues,
    };
  }
}
