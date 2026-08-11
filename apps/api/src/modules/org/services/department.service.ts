import { NotFoundError } from "@onetok/shared";
import type { DepartmentRepository } from "../repositories/department.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DepartmentService {
  constructor(private readonly repo: DepartmentRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const dept = await this.repo.findById(id);
    if (!dept || dept.companyId !== companyId) throw new NotFoundError("Department not found");
    return dept;
  }

  async create(data: { name: string; code?: string; description?: string; parentId?: string | null; managerId?: string | null; companyId: string }) {
    return this.repo.create(data);
  }

  async update(id: string, data: Partial<typeof import("@onetok/db").departments.$inferInsert>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Department not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["code", "description"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Department not found");
    await this.repo.delete(id);
  }
}
