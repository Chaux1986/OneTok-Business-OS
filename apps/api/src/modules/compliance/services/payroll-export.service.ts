import { BadRequestError, NotFoundError } from "@onetok/shared";
import type { PayRunRepository, PaySlipRepository } from "../../payroll/repositories/pay-run.repository.js";
import type { PayrollExportQueryDtoType } from "../dto/payroll-export.dto.js";

export class PayrollExportService {
  constructor(
    private readonly payRunRepo: PayRunRepository,
    private readonly paySlipRepo: PaySlipRepository,
  ) {}

  async exportCsv(query: PayrollExportQueryDtoType, companyId: string) {
    if (!query.payRunId && (!query.startDate || !query.endDate)) {
      throw new BadRequestError("Provide either a payRunId or a date range");
    }

    let payslips: any[] = [];

    if (query.payRunId) {
      const payRun = await this.payRunRepo.findByIdInCompany(query.payRunId, companyId);
      if (!payRun) throw new NotFoundError("Pay run not found");
      payslips = await this.paySlipRepo.findByPayRunId(query.payRunId);
    }

    if (!payslips.length) {
      return { data: "employee,number,grossPay,tax,superannuation,totalDeductions,netPay\n", filename: "payroll-export.csv" };
    }

    const header = "Employee,Pay Slip Number,Gross Pay,Tax,Superannuation,Total Deductions,Net Pay";
    const rows = payslips.map((ps) => {
      const empName = `${ps.firstName || ""} ${ps.lastName || ""}`.trim();
      return `${empName},${ps.number},${ps.grossPay},${ps.tax},${ps.superannuation},${ps.totalDeductions},${ps.netPay}`;
    });

    return {
      data: [header, ...rows].join("\n"),
      filename: `payroll-export-${query.payRunId || "all"}.csv`,
    };
  }

  async exportJson(query: PayrollExportQueryDtoType, companyId: string) {
    if (!query.payRunId && (!query.startDate || !query.endDate)) {
      throw new BadRequestError("Provide either a payRunId or a date range");
    }

    let payslips: any[] = [];
    if (query.payRunId) {
      const payRun = await this.payRunRepo.findByIdInCompany(query.payRunId, companyId);
      if (!payRun) throw new NotFoundError("Pay run not found");
      payslips = await this.paySlipRepo.findByPayRunId(query.payRunId);
    }

    return { data: payslips, filename: `payroll-export-${query.payRunId || "all"}.json` };
  }
}
