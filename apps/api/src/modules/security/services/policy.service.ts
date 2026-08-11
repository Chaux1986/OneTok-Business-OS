import { NotFoundError } from "@onetok/shared";
import type { SecurityPolicyRepository } from "../repositories/policy.repository.js";
import type { CreateSecurityPolicyDtoType, UpdateSecurityPolicyDtoType } from "../dto/policy.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SecurityPolicyService {
  constructor(private readonly repo: SecurityPolicyRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const policy = await this.repo.findById(id);
    if (!policy || policy.companyId !== companyId) throw new NotFoundError("Security policy not found");
    return policy;
  }

  async create(data: CreateSecurityPolicyDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      category: data.category || null,
      policyText: data.policyText || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: UpdateSecurityPolicyDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Security policy not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "category", "policyText"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Security policy not found");
    return this.repo.delete(id);
  }
}
