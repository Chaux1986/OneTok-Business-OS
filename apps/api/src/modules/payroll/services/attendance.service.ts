import { NotFoundError } from "@onetok/shared";
import type { AttendanceRepository } from "../repositories/attendance.repository.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import type { CreateAttendanceDtoType } from "../dto/attendance.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class AttendanceService {
  constructor(
    private readonly repo: AttendanceRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async getByDate(companyId: string, date: string) {
    return this.repo.findByDate(companyId, date);
  }

  async create(data: CreateAttendanceDtoType & { companyId: string }) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      date: data.date,
      clockIn: data.clockIn || null,
      clockOut: data.clockOut || null,
      status: data.status,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateAttendanceDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Attendance record not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["date", "clockIn", "clockOut", "notes"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Attendance record not found");
    return this.repo.delete(id);
  }
}
