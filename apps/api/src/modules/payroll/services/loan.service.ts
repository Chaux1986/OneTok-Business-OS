import { NotFoundError } from "@onetok/shared";
import type { LoanRepository } from "../repositories/loan.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateLoanDtoType } from "../dto/loan.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class LoanService {
  constructor(
    private readonly repo: LoanRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateLoanDtoType, companyId: string) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, companyId);
    return this.repo.create({
      employeeId: data.employeeId,
      loanType: data.loanType,
      principalAmount: data.principalAmount,
      outstandingBalance: data.principalAmount,
      interestRate: data.interestRate || null,
      installmentAmount: data.installmentAmount,
      totalInstallments: data.totalInstallments,
      startDate: data.startDate,
      endDate: data.endDate || null,
      notes: data.notes || null,
      status: "active",
    });
  }

  async update(id: string, data: Partial<CreateLoanDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Loan not found");
    return this.repo.update(id, sanitizeUpdate(data, { dropEmpty: ["loanType", "principalAmount", "interestRate", "installmentAmount", "totalInstallments", "startDate", "endDate", "notes"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Loan not found");
    return this.repo.delete(id);
  }
}
