import { db, subscriptionPlans } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SubscriptionPlanRepository {
  async findAll() {
    return db.select().from(subscriptionPlans).orderBy(desc(subscriptionPlans.createdAt));
  }
  async findById(id: string) {
    const [row] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, id)).limit(1);
    return row ?? null;
  }
  async create(data: typeof subscriptionPlans.$inferInsert) {
    const [row] = await db.insert(subscriptionPlans).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof subscriptionPlans.$inferInsert>) {
    const [row] = await db.update(subscriptionPlans).set(data).where(eq(subscriptionPlans.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(subscriptionPlans).where(eq(subscriptionPlans.id, id)).returning();
    return row ?? null;
  }
}
