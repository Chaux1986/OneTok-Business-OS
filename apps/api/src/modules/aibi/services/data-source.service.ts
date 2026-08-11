import { NotFoundError } from "@onetok/shared";
import type { DataSourceRepository } from "../repositories/data-source.repository.js";
import type { CreateDataSourceDtoType } from "../dto/data-source.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DataSourceService {
  constructor(private readonly repo: DataSourceRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const source = await this.repo.findById(id);
    if (!source || source.companyId !== companyId) throw new NotFoundError("Data source not found");
    return source;
  }

  async create(data: CreateDataSourceDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      type: data.type || null,
      connectionConfig: data.connectionConfig || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateDataSourceDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Data source not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["type", "connectionConfig"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Data source not found");
    return this.repo.delete(id);
  }
}
