import { db, taxReturns } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class TaxReturnRepository {
  async findById(id: string) {
    const [row] = await db.select().from(taxReturns).where(eq(taxReturns.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(taxReturns).where(and(eq(taxReturns.id, id), eq(taxReturns.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(taxReturns).where(eq(taxReturns.companyId, companyId)).orderBy(desc(taxReturns.startDate));
  }
  async create(data: typeof taxReturns.$inferInsert) {
    const [row] = await db.insert(taxReturns).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof taxReturns.$inferInsert>) {
    const [row] = await db.update(taxReturns).set(data).where(eq(taxReturns.id, id)).returning();
    return row ?? null;
  }
}
