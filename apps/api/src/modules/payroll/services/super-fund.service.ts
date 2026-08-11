import { NotFoundError } from "@onetok/shared";
import type { SuperFundRepository, EmployeeSuperFundRepository } from "../repositories/super-fund.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateSuperFundDtoType, AssignEmployeeSuperFundDtoType } from "../dto/super-fund.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SuperFundService {
  constructor(
    private readonly repo: SuperFundRepository,
    private readonly employeeFundRepo: EmployeeSuperFundRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateSuperFundDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      defaultRate: data.defaultRate,
      description: data.description || null,
    });
  }

  async update(id: string, data: Partial<CreateSuperFundDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Super fund not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["defaultRate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Super fund not found");
    return this.repo.delete(id);
  }

  async assignEmployee(data: AssignEmployeeSuperFundDtoType, companyId: string) {
    const fund = await this.repo.findById(data.superFundId);
    if (!fund || fund.companyId !== companyId) throw new NotFoundError("Super fund not found");
    const employee = await this.employeeRepo.findById(data.employeeId);
    if (!employee || employee.companyId !== companyId) throw new NotFoundError("Employee not found");
    return this.employeeFundRepo.upsert({
      employeeId: data.employeeId,
      superFundId: data.superFundId,
      membershipNumber: data.membershipNumber || null,
      contributionRate: data.contributionRate,
    });
  }

  async getEmployeeFunds(employeeId: string, companyId: string) {
    const employee = await this.employeeRepo.findById(employeeId);
    if (!employee || employee.companyId !== companyId) throw new NotFoundError("Employee not found");
    return this.employeeFundRepo.findByEmployeeId(employeeId);
  }
}
