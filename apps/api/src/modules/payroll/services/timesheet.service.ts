import { NotFoundError } from "@onetok/shared";
import type { TimesheetRepository } from "../repositories/timesheet.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class TimesheetService {
  constructor(private readonly repo: TimesheetRepository) {}

  async list(companyId: string, employeeId?: string, from?: string, to?: string) {
    if (employeeId) return this.repo.findByEmployeeId(employeeId, companyId);
    if (from && to) return this.repo.findByDateRange(companyId, from, to);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const entry = await this.repo.findById(id);
    if (!entry || entry.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    return entry;
  }

  async create(data: {
    companyId: string; employeeId: string; date: string; startTime?: string; endTime?: string;
    breakDuration?: number; totalHours: string; description?: string; projectId?: string;
  }) {
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      date: data.date,
      startTime: data.startTime || null,
      endTime: data.endTime || null,
      breakDuration: data.breakDuration ?? 0,
      totalHours: data.totalHours,
      description: data.description || null,
      projectId: data.projectId || null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["date", "startTime", "endTime", "description", "projectId"], dropEmpty: ["totalHours"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    await this.repo.delete(id);
  }

  async approve(id: string, approvedBy: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    return this.repo.update(id, { status: "approved", approvedBy, approvedAt: new Date() });
  }
}
