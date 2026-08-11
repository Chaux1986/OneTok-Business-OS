import { db, annualReturns } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class AnnualReturnRepository {
  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(annualReturns)
      .where(eq(annualReturns.companyId, companyId))
      .orderBy(desc(annualReturns.returnYear));
  }

  async findById(id: string) {
    return db.select().from(annualReturns).where(eq(annualReturns.id, id)).then((r) => r[0] ?? null);
  }

  async findByYear(companyId: string, returnYear: string) {
    return db
      .select()
      .from(annualReturns)
      .where(and(eq(annualReturns.companyId, companyId), eq(annualReturns.returnYear, returnYear)))
      .then((r) => r[0] ?? null);
  }

  async create(data: typeof annualReturns.$inferInsert) {
    return db.insert(annualReturns).values(data).returning().then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof annualReturns.$inferInsert>) {
    return db.update(annualReturns).set(data).where(eq(annualReturns.id, id)).returning().then((r) => r[0]);
  }

  async delete(id: string) {
    return db.delete(annualReturns).where(eq(annualReturns.id, id));
  }
}
