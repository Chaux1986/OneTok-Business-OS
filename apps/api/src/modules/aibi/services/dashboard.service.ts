import { NotFoundError } from "@onetok/shared";
import type { BiDashboardRepository } from "../repositories/dashboard.repository.js";
import type { CreateBiDashboardDtoType } from "../dto/dashboard.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class BiDashboardService {
  constructor(private readonly repo: BiDashboardRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const dashboard = await this.repo.findById(id);
    if (!dashboard || dashboard.companyId !== companyId) throw new NotFoundError("Dashboard not found");
    return dashboard;
  }

  async create(data: CreateBiDashboardDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      layout: data.layout || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateBiDashboardDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Dashboard not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "layout"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Dashboard not found");
    return this.repo.delete(id);
  }
}
