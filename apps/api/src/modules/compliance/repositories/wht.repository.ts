import { db, withholdingTaxRecords } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class WhtRepository {
  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(withholdingTaxRecords)
      .where(eq(withholdingTaxRecords.companyId, companyId))
      .orderBy(desc(withholdingTaxRecords.createdAt));
  }

  async findById(id: string) {
    return db.select().from(withholdingTaxRecords).where(eq(withholdingTaxRecords.id, id)).then((r) => r[0] ?? null);
  }

  async create(data: typeof withholdingTaxRecords.$inferInsert) {
    return db.insert(withholdingTaxRecords).values(data).returning().then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof withholdingTaxRecords.$inferInsert>) {
    return db.update(withholdingTaxRecords).set(data).where(eq(withholdingTaxRecords.id, id)).returning().then((r) => r[0]);
  }

  async delete(id: string) {
    return db.delete(withholdingTaxRecords).where(eq(withholdingTaxRecords.id, id));
  }
}
