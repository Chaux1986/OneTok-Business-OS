import { NotFoundError } from "@onetok/shared";
import type { EmployeeContractRepository } from "../repositories/employee-contract.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateEmployeeContractDtoType } from "../dto/employee-contract.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class EmployeeContractService {
  constructor(
    private readonly repo: EmployeeContractRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreateEmployeeContractDtoType & { companyId: string }) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      contractType: data.contractType,
      startDate: data.startDate,
      endDate: data.endDate || null,
      probationEndDate: data.probationEndDate || null,
      position: data.position || null,
      department: data.department || null,
      salary: data.salary || null,
      salaryFrequency: data.salaryFrequency || "monthly",
      workingHours: data.workingHours || null,
      terms: data.terms || null,
      documentUrl: data.documentUrl || null,
    });
  }

  async update(id: string, data: Partial<CreateEmployeeContractDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Contract not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["startDate", "endDate", "probationEndDate", "position", "department", "workingHours", "terms", "documentUrl"], dropEmpty: ["salary"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Contract not found");
    return this.repo.delete(id);
  }
}
