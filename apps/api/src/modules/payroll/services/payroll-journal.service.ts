import { BadRequestError, ConflictError, NotFoundError } from "@onetok/shared";
import type { PayRunRepository, PaySlipRepository } from "../repositories/pay-run.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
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
      totalGross = addDecimal(totalGross, ps.grossPay || "0");
      totalTax = addDecimal(totalTax, ps.tax || "0");
      totalSuper = addDecimal(totalSuper, ps.superannuation || "0");
      totalNet = addDecimal(totalNet, ps.netPay || "0");
    }

    if (!isPositive(totalGross)) throw new BadRequestError("Pay run has no calculated payslips to post");

    const description = dto.description || `Payroll posting for ${payRun.name}`;

    return this.payRunRepo.withTransaction(async (tx) => {
      const current = await this.payRunRepo.findById(dto.payRunId, tx);
      if (!current || current.journalEntryId) {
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
}
