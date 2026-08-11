import { NotFoundError } from "@onetok/shared";
import type { QueryRepository } from "../repositories/query.repository.js";
import type { CreateQueryDtoType } from "../dto/query.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class QueryService {
  constructor(private readonly repo: QueryRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const query = await this.repo.findById(id);
    if (!query || query.companyId !== companyId) throw new NotFoundError("Query not found");
    return query;
  }

  async create(data: CreateQueryDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      queryText: data.queryText || null,
      dataSource: data.dataSource || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateQueryDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Query not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "queryText", "dataSource"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Query not found");
    return this.repo.delete(id);
  }
}
