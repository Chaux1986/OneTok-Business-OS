import { NotFoundError } from "@onetok/shared";
import type { EmployeeAssetRepository } from "../repositories/employee-asset.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateEmployeeAssetDtoType } from "../dto/employee-asset.dto.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class EmployeeAssetService {
  constructor(
    private readonly repo: EmployeeAssetRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateEmployeeAssetDtoType & { companyId: string }) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      assetName: data.assetName,
      assetType: data.assetType,
      serialNumber: data.serialNumber || null,
      value: data.value || null,
      assignedDate: data.assignedDate,
      condition: data.condition || null,
      notes: data.notes || null,
    });
  }

  async returnAsset(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Asset assignment not found");
    return this.repo.update(id, { status: "returned", returnedDate: new Date().toISOString().split("T")[0] });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Asset assignment not found");
    return this.repo.delete(id);
  }
}
