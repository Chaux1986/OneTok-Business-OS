import { NotFoundError } from "@onetok/shared";
import type { InteractionRepository } from "../repositories/interaction.repository.js";
import type { CreateInteractionDtoType } from "../dto/interaction.dto.js";

export class InteractionService {
  constructor(private readonly repo: InteractionRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const interaction = await this.repo.findById(id);
    if (!interaction || interaction.companyId !== companyId) throw new NotFoundError("Interaction not found");
    return interaction;
  }

  async create(data: CreateInteractionDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      accountId: data.accountId || null,
      contactId: data.contactId || null,
      type: data.type || "note",
      direction: data.direction || "outbound",
      subject: data.subject,
      description: data.description || null,
      occurredAt: data.occurredAt ? new Date(data.occurredAt) : new Date(),
    });
  }

  async update(id: string, data: Partial<CreateInteractionDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Interaction not found");
    return this.repo.update(id, {
      accountId: data.accountId,
      contactId: data.contactId,
      type: data.type,
      direction: data.direction,
      subject: data.subject,
      description: data.description,
      occurredAt: data.occurredAt ? new Date(data.occurredAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Interaction not found");
    return this.repo.delete(id);
  }
}
