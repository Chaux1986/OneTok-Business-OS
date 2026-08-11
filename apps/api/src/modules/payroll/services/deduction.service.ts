import { NotFoundError } from "@onetok/shared";
import type { DeductionRepository } from "../repositories/deduction.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateDeductionDtoType, CreateDeductionTypeDtoType } from "../dto/deduction.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class DeductionService {
  constructor(
    private readonly repo: DeductionRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateDeductionDtoType, companyId: string) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, companyId);
    return this.repo.create({
      employeeId: data.employeeId,
      name: data.name,
      type: data.type,
      amount: data.amount,
      rate: data.rate || null,
      frequency: data.frequency,
      isMandatory: data.isMandatory,
      description: data.description || null,
    });
  }

  async update(id: string, data: Partial<CreateDeductionDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Deduction not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["rate", "description"], dropEmpty: ["amount"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Deduction not found");
    return this.repo.delete(id);
  }

  async listDeductionTypes(companyId: string) {
    return this.repo.findDeductionTypesByCompanyId(companyId);
  }

  async createDeductionType(data: CreateDeductionTypeDtoType) {
    return this.repo.createDeductionType(data);
  }

  async updateDeductionType(id: string, data: Partial<CreateDeductionTypeDtoType>, companyId: string) {
    const existing = await this.repo.findTypeByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Deduction type not found");
    return this.repo.updateDeductionType(id, data, companyId);
  }

  async deleteDeductionType(id: string, companyId: string) {
    const existing = await this.repo.findTypeByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Deduction type not found");
    return this.repo.deleteDeductionType(id, companyId);
  }
}
