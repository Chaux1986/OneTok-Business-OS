import { NotFoundError } from "@onetok/shared";
import type { SmsMessageRepository } from "../repositories/sms.repository.js";
import type { CreateSmsDtoType, UpdateSmsDtoType } from "../dto/sms.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SmsMessageService {
  constructor(private readonly repo: SmsMessageRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const sms = await this.repo.findById(id);
    if (!sms || sms.companyId !== companyId) throw new NotFoundError("SMS message not found");
    return sms;
  }

  async create(data: CreateSmsDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      phoneNumber: data.phoneNumber,
      message: data.message || null,
      status: data.status || "pending",
    });
  }

  async update(id: string, data: UpdateSmsDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("SMS message not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["message"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("SMS message not found");
    return this.repo.delete(id);
  }
}
