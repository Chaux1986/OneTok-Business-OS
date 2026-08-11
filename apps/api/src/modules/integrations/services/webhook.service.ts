import { NotFoundError } from "@onetok/shared";
import type { WebhookEndpointRepository } from "../repositories/webhook.repository.js";
import type { CreateWebhookEndpointDtoType } from "../dto/webhook.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WebhookEndpointService {
  constructor(private readonly repo: WebhookEndpointRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const webhook = await this.repo.findById(id);
    if (!webhook || webhook.companyId !== companyId) throw new NotFoundError("Webhook endpoint not found");
    return webhook;
  }

  async create(data: CreateWebhookEndpointDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      url: data.url,
      events: data.events || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Webhook endpoint not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["events"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Webhook endpoint not found");
    return this.repo.delete(id);
  }
}
