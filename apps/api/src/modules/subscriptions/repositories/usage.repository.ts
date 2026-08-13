import { db, usageRecords } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class UsageRecordRepository {
  async findById(id: string) {
    const [row] = await db.select().from(usageRecords).where(eq(usageRecords.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(usageRecords).where(eq(usageRecords.companyId, companyId)).orderBy(desc(usageRecords.createdAt));
  }
  async findBySubscriptionIdInCompany(subscriptionId: string, companyId: string) {
    return db.select().from(usageRecords).where(and(eq(usageRecords.subscriptionId, subscriptionId), eq(usageRecords.companyId, companyId))).orderBy(desc(usageRecords.createdAt));
  }
  async create(data: typeof usageRecords.$inferInsert) {
    const [row] = await db.insert(usageRecords).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof usageRecords.$inferInsert>) {
    const [row] = await db.update(usageRecords).set(data).where(eq(usageRecords.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(usageRecords).where(eq(usageRecords.id, id)).returning();
    return row ?? null;
  }
}
