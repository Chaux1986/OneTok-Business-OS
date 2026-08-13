import { db, subscriptions } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class SubscriptionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(subscriptions).where(eq(subscriptions.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(subscriptions).where(eq(subscriptions.companyId, companyId)).orderBy(desc(subscriptions.createdAt));
  }
  async findByPlanIdInCompany(planId: string, companyId: string) {
    return db.select().from(subscriptions).where(and(eq(subscriptions.planId, planId), eq(subscriptions.companyId, companyId))).orderBy(desc(subscriptions.createdAt));
  }
  async create(data: typeof subscriptions.$inferInsert) {
    const [row] = await db.insert(subscriptions).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof subscriptions.$inferInsert>) {
    const [row] = await db.update(subscriptions).set(data).where(eq(subscriptions.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(subscriptions).where(eq(subscriptions.id, id)).returning();
    return row ?? null;
  }
}
