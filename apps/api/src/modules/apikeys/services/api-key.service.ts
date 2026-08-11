import { randomBytes, createHash } from "node:crypto";
import { NotFoundError } from "@onetok/shared";
import type { ApiKeyRepository } from "../repositories/api-key.repository.js";

export class ApiKeyService {
  constructor(private readonly repo: ApiKeyRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const key = await this.repo.findById(id);
    if (!key || key.companyId !== companyId) throw new NotFoundError("API key not found");
    return key;
  }

  async create(data: { name: string; expiresAt?: string; permissions?: string[]; companyId: string; userId: string }) {
    const rawKey = `otk_${randomBytes(32).toString("hex")}`;
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const prefix = rawKey.slice(0, 8);

    const result = await this.repo.create({
      name: data.name,
      keyHash,
      prefix,
      companyId: data.companyId,
      userId: data.userId,
      permissions: data.permissions ?? [],
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    });

    return { ...result, rawKey };
  }

  async update(id: string, data: { name?: string; isActive?: boolean; permissions?: string[] }, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("API key not found");
    return this.repo.update(id, data);
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("API key not found");
    await this.repo.delete(id);
  }
}
