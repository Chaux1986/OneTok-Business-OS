import { ConflictError, NotFoundError, BadRequestError } from "@onetok/shared";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateEmployeeDtoType } from "../dto/payroll.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class EmployeeService {
  constructor(private readonly repo: EmployeeRepository) {}

  async list(companyId: string, pagination?: PaginationQuery) {
    const [data, total] = await Promise.all([
      this.repo.findByCompanyId(companyId, pagination),
      this.repo.countByCompanyId(companyId),
    ]);
    const { page = 1, limit = 25 } = pagination ?? {};
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getById(id: string, companyId: string) {
    const emp = await this.repo.findById(id);
    if (!emp || emp.companyId !== companyId) throw new NotFoundError("Employee not found");
    return emp;
  }

  async create(data: CreateEmployeeDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      branchId: data.branchId || null,
      employeeNumber: data.employeeNumber,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email || null,
      phone: data.phone || null,
      dateOfBirth: data.dateOfBirth || null,
      gender: data.gender || null,
      taxFileNumber: data.taxFileNumber || null,
      socialSecurityNumber: data.socialSecurityNumber || null,
      bankAccountName: data.bankAccountName || null,
      bankAccountNumber: data.bankAccountNumber || null,
      bankName: data.bankName || null,
      department: data.department || null,
      position: data.position || null,
      startDate: data.startDate,
      employmentType: data.employmentType || "full_time",
      baseSalary: data.baseSalary || "0",
      payFrequency: data.payFrequency || "monthly",
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Employee not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["email", "phone", "dateOfBirth", "gender", "taxFileNumber", "socialSecurityNumber", "bankAccountName", "bankAccountNumber", "bankName", "department", "position", "branchId", "startDate"], dropEmpty: ["baseSalary"] }));
  }

  async terminate(id: string, companyId: string, endDate: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Employee not found");
    return this.repo.update(id, { isActive: false, endDate });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Employee not found");
    await this.repo.delete(id);
  }

  async getLeaveBalances(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Employee not found");
    return this.repo.findLeaveBalances(id);
  }
}
