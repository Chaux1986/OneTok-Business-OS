import { NotFoundError } from "@onetok/shared";
import type { SecurityIncidentRepository } from "../repositories/incident.repository.js";
import type { CreateSecurityIncidentDtoType, UpdateSecurityIncidentDtoType } from "../dto/incident.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SecurityIncidentService {
  constructor(private readonly repo: SecurityIncidentRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const incident = await this.repo.findById(id);
    if (!incident || incident.companyId !== companyId) throw new NotFoundError("Security incident not found");
    return incident;
  }

  async create(data: CreateSecurityIncidentDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      title: data.title,
      description: data.description || null,
      severity: data.severity || "medium",
      status: data.status || "open",
      assignedTo: data.assignedTo || null,
    });
  }

  async update(id: string, data: UpdateSecurityIncidentDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Security incident not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "assignedTo"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Security incident not found");
    return this.repo.delete(id);
  }
}
