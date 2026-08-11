import { NotFoundError } from "@onetok/shared";
import type { EmailRepository } from "../repositories/email.repository.js";
import type { CreateEmailDtoType, UpdateEmailDtoType } from "../dto/email.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class EmailService {
  constructor(private readonly repo: EmailRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const email = await this.repo.findById(id);
    if (!email || email.companyId !== companyId) throw new NotFoundError("Email not found");
    return email;
  }

  async create(data: CreateEmailDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      toAddress: data.toAddress,
      fromAddress: data.fromAddress || null,
      subject: data.subject || null,
      body: data.body || null,
      status: data.status || "pending",
    });
  }

  async update(id: string, data: UpdateEmailDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Email not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["fromAddress", "subject", "body"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Email not found");
    return this.repo.delete(id);
  }
}
