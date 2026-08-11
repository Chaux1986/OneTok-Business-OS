import { NotFoundError } from "@onetok/shared";
import type { SystemSettingRepository } from "../repositories/setting.repository.js";
import type { CreateSystemSettingDtoType } from "../dto/setting.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SystemSettingService {
  constructor(private readonly repo: SystemSettingRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const setting = await this.repo.findById(id);
    if (!setting || setting.companyId !== companyId) throw new NotFoundError("System setting not found");
    return setting;
  }

  async create(data: CreateSystemSettingDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      key: data.key,
      value: data.value || null,
      description: data.description || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateSystemSettingDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("System setting not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["value", "description"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("System setting not found");
    return this.repo.delete(id);
  }
}
