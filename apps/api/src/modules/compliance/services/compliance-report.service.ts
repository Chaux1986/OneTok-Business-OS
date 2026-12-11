import type { IrcRepository } from "../repositories/irc.repository.js";
import type { WhtRepository } from "../repositories/wht.repository.js";
import type { AnnualReturnRepository } from "../repositories/annual-return.repository.js";
import type { PayRunRepository } from "../../payroll/repositories/pay-run.repository.js";
import { addDecimal } from "../../accounting/money.js";

export class ComplianceReportService {
  constructor(
    private readonly ircRepo: IrcRepository,
    private readonly whtRepo: WhtRepository,
    private readonly annualReturnRepo: AnnualReturnRepository,
    private readonly payRunRepo: PayRunRepository,
  ) {}

  async getSummary(companyId: string) {
    const ircRecords = await this.ircRepo.findByCompanyId(companyId);
    const whtRecords = await this.whtRepo.findByCompanyId(companyId);
    const annualReturns = await this.annualReturnRepo.findByCompanyId(companyId);
    const payRuns = await this.payRunRepo.findByCompanyId(companyId);

    const totalSwtFiled = ircRecords.filter((r) => r.status === "filed").length;
    const totalSwtDue = ircRecords.filter((r) => r.status === "draft").length;
    const totalWhtAmount = whtRecords.reduce((sum, r) => addDecimal(sum, r.whtAmount || "0"), "0");
    const totalAnnualReturnsFiled = annualReturns.filter((r) => r.status === "filed").length;
    const totalPayrollTax = payRuns.reduce((sum, r) => addDecimal(sum, r.totalTax || "0"), "0");

    return {
      totalIrcRecords: ircRecords.length,
      totalSwtFiled,
      totalSwtDue,
      totalWhtRecords: whtRecords.length,
      totalWhtAmount,
      totalAnnualReturns: annualReturns.length,
      totalAnnualReturnsFiled,
      totalPayrollTax,
      totalPayRuns: payRuns.length,
    };
  }
}
