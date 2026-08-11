import { BadRequestError, NotFoundError } from "@onetok/shared";
import type { PayRunRepository, PaySlipRepository } from "../repositories/pay-run.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { CreatePayrollJournalDtoType } from "../dto/payroll-journal.dto.js";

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

    const totalGross = payslips.reduce((sum, ps) => sum + parseFloat(ps.grossPay || "0"), 0);
    const totalDeductions = payslips.reduce((sum, ps) => sum + parseFloat(ps.totalDeductions || "0"), 0);
    const totalNet = payslips.reduce((sum, ps) => sum + parseFloat(ps.netPay || "0"), 0);

    if (totalGross <= 0) throw new BadRequestError("Pay run has no calculated payslips to post");

    const description = dto.description || `Payroll posting for ${payRun.name}`;

    const salaryExpenseAccount = await this.accountRepo.findByCodeAndCompany("5000", dto.companyId);
    const netPayLiabilityAccount = await this.accountRepo.findByCodeAndCompany("2100", dto.companyId);
    const taxPayableAccount = await this.accountRepo.findByCodeAndCompany("2200", dto.companyId);

    if (!salaryExpenseAccount) throw new NotFoundError("Salary expense account (5000) not found");

    const lines: { accountId: string; debit: string; credit: string; description?: string }[] = [
      { accountId: salaryExpenseAccount.id, debit: totalGross.toString(), credit: "0", description: "Salary Expense" },
    ];

    if (netPayLiabilityAccount) {
      lines.push({ accountId: netPayLiabilityAccount.id, debit: "0", credit: totalNet.toString(), description: "Net Pay Liability" });
    }

    if (taxPayableAccount && totalDeductions > 0) {
      lines.push({ accountId: taxPayableAccount.id, debit: "0", credit: totalDeductions.toString(), description: "PAYG/Tax Payable" });
    }

    return this.postingEngine.createAndPost({
      companyId: dto.companyId,
      userId: dto.userId,
      date: dto.journalDate,
      type: "payroll",
      description,
      reference: payRun.name,
      lines,
    });
  }
}
