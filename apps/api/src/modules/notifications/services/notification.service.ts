import { NotificationRepository } from "../repositories/notification.repository.js";
import { SSEService } from "./sse.service.js";

export class NotificationService {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly sseService: SSEService,
  ) {}

  async list(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const [data, unreadCount] = await Promise.all([
      this.repo.findByUserId(userId, limit, offset),
      this.repo.countUnreadByUserId(userId),
    ]);
    return { data, unreadCount };
  }

  async create(data: {
    companyId: string;
    userId: string;
    type: string;
    title: string;
    message?: string;
    link?: string;
    metadata?: Record<string, unknown>;
  }) {
    const result = await this.repo.create(data);
    this.sseService.notify(data.userId, "notification", result);
    return result;
  }

  async markAsRead(id: string, userId: string) {
    return this.repo.markAsRead(id, userId);
  }

  async markAllAsRead(userId: string) {
    await this.repo.markAllAsRead(userId);
  }

  async delete(id: string, userId: string) {
    await this.repo.delete(id, userId);
  }
}
