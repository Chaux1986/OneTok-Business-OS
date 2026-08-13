import { db, workflows } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class WorkflowRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflows).where(eq(workflows.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(workflows).where(and(eq(workflows.id, id), eq(workflows.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(workflows).where(eq(workflows.companyId, companyId)).orderBy(desc(workflows.createdAt));
  }
  async findActiveByTriggerEvent(companyId: string, eventType: string) {
    return db
      .select()
      .from(workflows)
      .where(
        and(
          eq(workflows.companyId, companyId),
          eq(workflows.triggerEvent, eventType),
          eq(workflows.isActive, true),
        ),
      );
  }
  async create(data: typeof workflows.$inferInsert) {
    const [row] = await db.insert(workflows).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof workflows.$inferInsert>) {
    const [row] = await db.update(workflows).set(data).where(eq(workflows.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(workflows).where(eq(workflows.id, id)).returning();
    return row ?? null;
  }
}
