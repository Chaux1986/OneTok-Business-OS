import { NotFoundError } from "@onetok/shared";
import type { AdvanceRepository } from "../repositories/advance.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateAdvanceDtoType } from "../dto/advance.dto.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class AdvanceService {
  constructor(
    private readonly repo: AdvanceRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateAdvanceDtoType, companyId: string) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, companyId);
    return this.repo.create({
      employeeId: data.employeeId,
      amount: data.amount,
      requestDate: data.requestDate,
      repaymentDate: data.repaymentDate || null,
      repaymentInstallments: data.repaymentInstallments,
      outstandingBalance: data.amount,
      reason: data.reason || null,
      status: "pending",
    });
  }

  async approve(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Advance not found");
    return this.repo.update(id, { status: "approved" });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Advance not found");
    return this.repo.delete(id);
  }
}
