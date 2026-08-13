import { NotFoundError } from "@onetok/shared";
import type { IntegrationCredentialRepository } from "../repositories/credential.repository.js";
import type { CreateIntegrationCredentialDtoType } from "../dto/credential.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import { encryptSecret } from "../../common/encryption.js";

type CredentialRow = { credentialValue: string | null };

const MASKED_VALUE = "********";

function maskSecret<T extends CredentialRow>(row: T): T {
  return { ...row, credentialValue: row.credentialValue ? MASKED_VALUE : null };
}

export class IntegrationCredentialService {
  constructor(private readonly repo: IntegrationCredentialRepository) {}

  async list(companyId: string) {
    const rows = await this.repo.findByCompanyId(companyId);
    return rows.map((row) => maskSecret(row));
  }

  async listByIntegration(integrationId: string, companyId: string) {
    const rows = await this.repo.findByIntegrationIdInCompany(integrationId, companyId);
    return rows.map((row) => maskSecret(row));
  }

  async getById(id: string, companyId: string) {
    const credential = await this.repo.findById(id);
    if (!credential || credential.companyId !== companyId) throw new NotFoundError("Integration credential not found");
    return maskSecret(credential);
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
    if (clean.credentialValue === MASKED_VALUE) {
      delete clean.credentialValue;
    } else if (clean.credentialValue) {
      clean.credentialValue = encryptSecret(String(clean.credentialValue));
    }
    const updated = await this.repo.update(id, clean);
    return updated ? maskSecret(updated) : null;
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration credential not found");
    return this.repo.delete(id);
  }
}
