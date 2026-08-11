import { db, notifications } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class NotificationRepository {
  async findByUserId(userId: string, limit = 20, offset = 0) {
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async countUnreadByUserId(userId: string) {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return Number(result?.count ?? 0);
  }

  async create(data: typeof notifications.$inferInsert) {
    const [notification] = await db.insert(notifications).values(data).returning();
    return notification;
  }

  async markAsRead(id: string, userId: string) {
    const [notification] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return notification ?? null;
  }

  async markAllAsRead(userId: string) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  }

  async delete(id: string, userId: string) {
    await db
      .delete(notifications)
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
  }
}

export const notificationRepository = new NotificationRepository();
