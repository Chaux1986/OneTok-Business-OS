import { NotFoundError } from "@onetok/shared";
import type { LeaveRequestRepository } from "../repositories/leave-request.repository.js";
import type { CreateLeaveRequestDtoType } from "../dto/leave-request.dto.js";

export class LeaveRequestService {
  constructor(private readonly repo: LeaveRequestRepository) {}

  async list(companyId: string, employeeId?: string) {
    if (employeeId) return this.repo.findByEmployeeId(employeeId, companyId);
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateLeaveRequestDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      leaveType: data.leaveType,
      startDate: data.startDate,
      endDate: data.endDate,
      days: data.days,
      reason: data.reason || null,
      status: "pending",
    });
  }

  async approve(id: string, companyId: string, approvedBy: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Leave request not found");
    return this.repo.update(id, { status: "approved", approvedBy });
  }

  async reject(id: string, companyId: string, notes?: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Leave request not found");
    return this.repo.update(id, { status: "rejected", notes: notes || null });
  }
}
