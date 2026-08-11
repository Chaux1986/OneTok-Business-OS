import { NotFoundError } from "@onetok/shared";
import type { IntegrationCredentialRepository } from "../repositories/credential.repository.js";
import type { CreateIntegrationCredentialDtoType } from "../dto/credential.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { encryptSecret, decryptSecret } from "../../common/encryption.js";

type CredentialRow = { credentialValue: string | null };

export class IntegrationCredentialService {
  constructor(private readonly repo: IntegrationCredentialRepository) {}

  private decrypt<T extends CredentialRow>(row: T): T {
    if (row.credentialValue) row.credentialValue = decryptSecret(row.credentialValue);
    return row;
  }

  async list(companyId: string) {
    const rows = await this.repo.findByCompanyId(companyId);
    return rows.map((row) => this.decrypt(row));
  }

  async listByIntegration(integrationId: string) {
    const rows = await this.repo.findByIntegrationId(integrationId);
    return rows.map((row) => this.decrypt(row));
  }

  async getById(id: string, companyId: string) {
    const credential = await this.repo.findById(id);
    if (!credential || credential.companyId !== companyId) throw new NotFoundError("Integration credential not found");
    return this.decrypt(credential);
  }

  async create(data: CreateIntegrationCredentialDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      integrationId: data.integrationId || null,
      name: data.name,
      credentialValue: data.credentialValue ? encryptSecret(data.credentialValue) : null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration credential not found");
    const clean = sanitizeUpdate(data, { nullEmpty: ["integrationId", "credentialValue"] });
    if (clean.credentialValue) clean.credentialValue = encryptSecret(String(clean.credentialValue));
    const updated = await this.repo.update(id, clean);
    return updated ? this.decrypt(updated) : null;
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration credential not found");
    return this.repo.delete(id);
  }
}
