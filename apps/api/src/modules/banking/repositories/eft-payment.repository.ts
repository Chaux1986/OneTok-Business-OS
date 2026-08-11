import { db, eftPayments } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class EftPaymentRepository {
  async findById(id: string) {
    const [row] = await db.select().from(eftPayments).where(eq(eftPayments.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(eftPayments).where(eq(eftPayments.companyId, companyId)).orderBy(desc(eftPayments.createdAt));
  }

  async create(data: typeof eftPayments.$inferInsert) {
    const [row] = await db.insert(eftPayments).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof eftPayments.$inferInsert>) {
    const [row] = await db.update(eftPayments).set(data).where(eq(eftPayments.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    const [row] = await db.delete(eftPayments).where(eq(eftPayments.id, id)).returning();
    return row ?? null;
  }
}
