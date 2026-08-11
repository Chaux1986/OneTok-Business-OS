import { NotFoundError } from "@onetok/shared";
import type { ChatMessageRepository } from "../repositories/chat.repository.js";
import type { CreateChatMessageDtoType, UpdateChatMessageDtoType } from "../dto/chat.dto.js";

export class ChatMessageService {
  constructor(private readonly repo: ChatMessageRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const message = await this.repo.findById(id);
    if (!message || message.companyId !== companyId) throw new NotFoundError("Chat message not found");
    return message;
  }

  async create(data: CreateChatMessageDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      senderName: data.senderName || null,
      channel: data.channel || null,
      content: data.content || null,
      sentAt: data.sentAt ? new Date(data.sentAt) : new Date(),
    });
  }

  async update(id: string, data: UpdateChatMessageDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Chat message not found");
    return this.repo.update(id, {
      senderName: data.senderName,
      channel: data.channel,
      content: data.content,
      sentAt: data.sentAt ? new Date(data.sentAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Chat message not found");
    return this.repo.delete(id);
  }
}
