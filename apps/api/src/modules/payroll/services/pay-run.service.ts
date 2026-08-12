import { ConflictError, NotFoundError, BadRequestError } from "@onetok/shared";
import type { PayRunRepository, PaySlipRepository } from "../repositories/pay-run.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { JournalEntryRepository } from "../../accounting/repositories/journal-entry.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import type { CreatePayRunDtoType } from "../dto/payroll.dto.js";


const PNG_TAX_BRACKETS = [
  { threshold: 0, rate: 0, cumulative: 0 },
  { threshold: 20000, rate: 0.22, cumulative: 0 },
  { threshold: 35000, rate: 0.30, cumulative: 3300 },
  { threshold: 70000, rate: 0.35, cumulative: 13800 },
  { threshold: 120000, rate: 0.37, cumulative: 31300 },
  { threshold: 350000, rate: 0.40, cumulative: 116900 },
];


function calculatePNGTax(annualSalary: number): number {
  let bracket = PNG_TAX_BRACKETS[0];
  for (let i = PNG_TAX_BRACKETS.length - 1; i >= 0; i--) {
    if (annualSalary >= PNG_TAX_BRACKETS[i].threshold) {
      bracket = PNG_TAX_BRACKETS[i];
      break;
    }
  }
  const taxable = annualSalary - bracket.threshold;
  return bracket.cumulative + taxable * bracket.rate;
}


function calculateSuperannuation(annualSalary: number): number {
  const SG_RATE = 0.06;
  return annualSalary * SG_RATE;
}


export class PayRunService {
  constructor(
    private readonly payRunRepo: PayRunRepository,
    private readonly paySlipRepo: PaySlipRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
    private readonly journalEntryRepo?: JournalEntryRepository,
  ) {}

  async list(companyId: string) {
    return this.payRunRepo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const payRun = await this.payRunRepo.findById(id);
    if (!payRun || payRun.companyId !== companyId) throw new NotFoundError("Pay run not found");
    const slips = await this.paySlipRepo.findByPayRunId(id);
    const enrichedSlips = await Promise.all(slips.map(async (slip) => {
      const emp = await this.employeeRepo.findById(slip.employeeId);
      const lines = await this.paySlipRepo.findLinesByPaySlipId(slip.id);
      return {
        ...slip,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
        employeeNumber: emp?.employeeNumber || "",
        lines,
      };
    }));
    return { ...payRun, slips: enrichedSlips };
  }

  async create(data: CreatePayRunDtoType & { companyId: string }) {
    const number = await this.payRunRepo.getNextNumber(data.companyId);
    const employees = await this.employeeRepo.findByCompanyId(data.companyId);
    const activeEmps = employees.filter((e) => e.isActive);

    const payRun = await this.payRunRepo.create({
      companyId: data.companyId,
      number,
      name: data.name,
      startDate: data.startDate,
      endDate: data.endDate,
      payDate: data.payDate,
      status: "draft",
      employeeCount: activeEmps.length,
    });

    let totalGross = 0;
    let totalTax = 0;
    let totalSuper = 0;
    let totalDeductions = 0;

    for (const emp of activeEmps) {
      const annualSalary = Number(emp.baseSalary) || 0;
      let periodGross = 0;

      if (emp.payFrequency === "monthly") periodGross = annualSalary / 12;
      else if (emp.payFrequency === "fortnightly") periodGross = annualSalary / 26;
      else if (emp.payFrequency === "weekly") periodGross = annualSalary / 52;

      const annualTax = calculatePNGTax(annualSalary);
      let periodTax = 0;
      if (emp.payFrequency === "monthly") periodTax = annualTax / 12;
      else if (emp.payFrequency === "fortnightly") periodTax = annualTax / 26;
      else if (emp.payFrequency === "weekly") periodTax = annualTax / 52;

      const periodSuper = emp.employmentType === "full_time" ? calculateSuperannuation(annualSalary) / (emp.payFrequency === "monthly" ? 12 : emp.payFrequency === "fortnightly" ? 26 : 52) : 0;

      const netPay = periodGross - periodTax - periodSuper;

      const slipNumber = await this.paySlipRepo.getNextNumber(data.companyId);

      const slip = await this.paySlipRepo.create({
        companyId: data.companyId,
        employeeId: emp.id,
        payRunId: payRun.id,
        number: slipNumber,
        startDate: data.startDate,
        endDate: data.endDate,
        payDate: data.payDate,
        grossPay: String(periodGross),
        tax: String(periodTax),
        superannuation: String(periodSuper),
        totalDeductions: String(periodSuper),
        netPay: String(netPay),
      });

      await this.paySlipRepo.createLines([
        { paySlipId: slip.id, type: "earning", category: "base", name: "Base Salary", amount: String(periodGross) },
        { paySlipId: slip.id, type: "deduction", category: "tax", name: "Income Tax (SWT)", amount: String(periodTax) },
        ...(periodSuper > 0 ? [{ paySlipId: slip.id, type: "deduction", category: "superannuation", name: "Nambawan Super", amount: String(periodSuper) }] : []),
      ]);

      totalGross += periodGross;
      totalTax += periodTax;
      totalSuper += periodSuper;
      totalDeductions += periodSuper;
    }

    await this.payRunRepo.update(payRun.id, {
      totalGross: String(totalGross),
      totalTax: String(totalTax),
      totalDeductions: String(totalDeductions),
      totalNet: String(totalGross - totalTax - totalDeductions),
    });

    return this.getById(payRun.id, data.companyId);
  }

  async approve(id: string, companyId: string) {
    const payRun = await this.payRunRepo.findById(id);
    if (!payRun || payRun.companyId !== companyId) throw new NotFoundError("Pay run not found");
    if (payRun.status !== "draft") throw new BadRequestError("Only draft pay runs can be approved");
    await this.payRunRepo.update(id, { status: "approved" });
    return this.getById(id, companyId);
  }

  async process(id: string, companyId: string) {
    const payRun = await this.payRunRepo.findById(id);
    if (!payRun || payRun.companyId !== companyId) throw new NotFoundError("Pay run not found");
    if (payRun.status !== "approved") throw new BadRequestError("Only approved pay runs can be processed");
    await this.payRunRepo.update(id, { status: "processed" });
    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string, userId: string, reason?: string) {
    const payRun = await this.payRunRepo.findById(id);
    if (!payRun || payRun.companyId !== companyId) throw new NotFoundError("Pay run not found");

    const postingEngine = this.postingEngine;
    const journalEntryRepo = this.journalEntryRepo;

    if (!postingEngine || !journalEntryRepo) {
      const updated = await this.payRunRepo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null });
      if (!updated) throw new BadRequestError("Pay run is already voided");
      await this.paySlipRepo.markVoidedByPayRun(id, { voidedBy: userId, voidReason: reason ?? null });
      return this.getById(id, companyId);
    }

    await this.payRunRepo.withTransaction(async (tx) => {
      const current = await this.payRunRepo.findById(id, tx);
      if (!current || current.companyId !== companyId) throw new NotFoundError("Pay run not found");
      if (current.voidedAt) throw new BadRequestError("Pay run is already voided");

      if (current.journalEntryId) {
        const original = await journalEntryRepo.findById(current.journalEntryId, tx);
        if (!original) throw new NotFoundError("Original journal entry not found");
        if (original.status !== "posted") throw new BadRequestError("Cannot void: original journal entry is not posted");

        const lines = await journalEntryRepo.findLinesByEntryId(original.id, tx);
        await postingEngine.createAndPost({
          companyId,
          userId,
          date: new Date().toISOString().slice(0, 10),
          type: "payroll_void",
          description: `Void of pay run ${current.number} — reverses journal entry ${original.number}`,
          reference: current.number,
          lines: lines.map((l) => ({
            accountId: l.accountId,
            debit: String(l.credit),
            credit: String(l.debit),
            description: l.description ?? undefined,
          })),
        }, tx);
      }

      const updated = await this.payRunRepo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
      if (!updated) throw new BadRequestError("Pay run is already voided");

      await this.paySlipRepo.markVoidedByPayRun(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
    });

    return this.getById(id, companyId);
  }
}
