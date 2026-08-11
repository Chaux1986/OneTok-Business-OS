import { NotFoundError } from "@onetok/shared";
import type { ReportRepository } from "../repositories/report.repository.js";
import type { CreateReportDtoType } from "../dto/report.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ReportService {
  constructor(private readonly repo: ReportRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const report = await this.repo.findById(id);
    if (!report || report.companyId !== companyId) throw new NotFoundError("Report not found");
    return report;
  }

  async create(data: CreateReportDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      reportType: data.reportType || null,
      config: data.config || null,
      createdBy: data.createdBy || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateReportDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Report not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "reportType", "config", "createdBy"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Report not found");
    return this.repo.delete(id);
  }
}
