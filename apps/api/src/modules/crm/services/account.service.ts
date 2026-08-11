import { NotFoundError } from "@onetok/shared";
import type { CrmAccountRepository } from "../repositories/account.repository.js";
import type { CreateAccountDtoType } from "../dto/account.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CrmAccountService {
  constructor(private readonly repo: CrmAccountRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const account = await this.repo.findById(id);
    if (!account || account.companyId !== companyId) throw new NotFoundError("Account not found");
    return account;
  }

  async create(data: CreateAccountDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      industry: data.industry || null,
      website: data.website || null,
      phone: data.phone || null,
      email: data.email || null,
      billingAddress: data.billingAddress || null,
      shippingAddress: data.shippingAddress || null,
      type: data.type || "customer",
      isActive: data.isActive ?? true,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateAccountDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Account not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["industry", "website", "phone", "email", "billingAddress", "shippingAddress", "notes"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Account not found");
    return this.repo.delete(id);
  }
}
