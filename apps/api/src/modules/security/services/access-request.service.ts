import { NotFoundError } from "@onetok/shared";
import type { AccessRequestRepository } from "../repositories/access-request.repository.js";
import type { CreateAccessRequestDtoType, UpdateAccessRequestDtoType } from "../dto/access-request.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class AccessRequestService {
  constructor(private readonly repo: AccessRequestRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const request = await this.repo.findById(id);
    if (!request || request.companyId !== companyId) throw new NotFoundError("Access request not found");
    return request;
  }

  async create(data: CreateAccessRequestDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      requesterName: data.requesterName,
      resource: data.resource || null,
      reason: data.reason || null,
      status: data.status || "pending",
    });
  }

  async update(id: string, data: UpdateAccessRequestDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Access request not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["resource", "reason"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Access request not found");
    return this.repo.delete(id);
  }
}
