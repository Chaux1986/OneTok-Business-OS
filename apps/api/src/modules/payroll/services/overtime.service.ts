import { NotFoundError } from "@onetok/shared";
import type { OvertimeRepository } from "../repositories/overtime.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateOvertimeDtoType } from "../dto/overtime.dto.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class OvertimeService {
  constructor(
    private readonly repo: OvertimeRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateOvertimeDtoType, companyId: string) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, companyId);
    return this.repo.create({
      employeeId: data.employeeId,
      date: data.date,
      hours: data.hours,
      rateMultiplier: data.rateMultiplier,
      type: data.type,
      description: data.description || null,
      status: "pending",
    });
  }

  async approve(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Overtime entry not found");
    return this.repo.update(id, { status: "approved" });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Overtime entry not found");
    return this.repo.delete(id);
  }
}
