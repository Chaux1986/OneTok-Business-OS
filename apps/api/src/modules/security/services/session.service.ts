import { NotFoundError } from "@onetok/shared";
import type { LoginSessionRepository } from "../repositories/session.repository.js";
import type { CreateLoginSessionDtoType, UpdateLoginSessionDtoType } from "../dto/session.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class LoginSessionService {
  constructor(private readonly repo: LoginSessionRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const session = await this.repo.findById(id);
    if (!session || session.companyId !== companyId) throw new NotFoundError("Login session not found");
    return session;
  }

  async create(data: CreateLoginSessionDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      username: data.username || null,
      ipAddress: data.ipAddress || null,
      userAgent: data.userAgent || null,
      status: data.status || "active",
    });
  }

  async update(id: string, data: UpdateLoginSessionDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Login session not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["username", "ipAddress", "userAgent"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Login session not found");
    return this.repo.delete(id);
  }
}
