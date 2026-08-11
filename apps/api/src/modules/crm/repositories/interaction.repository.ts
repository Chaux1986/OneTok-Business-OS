import { db, interactions } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class InteractionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(interactions).where(eq(interactions.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(interactions).where(eq(interactions.companyId, companyId)).orderBy(desc(interactions.occurredAt));
  }
  async create(data: typeof interactions.$inferInsert) {
    const [row] = await db.insert(interactions).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof interactions.$inferInsert>) {
    const [row] = await db.update(interactions).set(data).where(eq(interactions.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(interactions).where(eq(interactions.id, id)).returning();
    return row ?? null;
  }
}
