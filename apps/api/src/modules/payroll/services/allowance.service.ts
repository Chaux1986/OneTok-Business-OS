import { NotFoundError } from "@onetok/shared";
import type { AllowanceRepository } from "../repositories/allowance.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateAllowanceDtoType } from "../dto/allowance.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class AllowanceService {
  constructor(
    private readonly repo: AllowanceRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateAllowanceDtoType, companyId: string) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, companyId);
    return this.repo.create({
      employeeId: data.employeeId,
      name: data.name,
      type: data.type,
      amount: data.amount,
      frequency: data.frequency,
      isTaxable: data.isTaxable,
      description: data.description || null,
    });
  }

  async update(id: string, data: Partial<CreateAllowanceDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Allowance not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["amount"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Allowance not found");
    return this.repo.delete(id);
  }
}
