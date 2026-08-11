import { db, scheduledTasks } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class ScheduledTaskRepository {
  async findById(id: string) {
    const [row] = await db.select().from(scheduledTasks).where(eq(scheduledTasks.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(scheduledTasks).where(eq(scheduledTasks.companyId, companyId)).orderBy(desc(scheduledTasks.createdAt));
  }
  async create(data: typeof scheduledTasks.$inferInsert) {
    const [row] = await db.insert(scheduledTasks).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof scheduledTasks.$inferInsert>) {
    const [row] = await db.update(scheduledTasks).set(data).where(eq(scheduledTasks.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(scheduledTasks).where(eq(scheduledTasks.id, id)).returning();
    return row ?? null;
  }
}
