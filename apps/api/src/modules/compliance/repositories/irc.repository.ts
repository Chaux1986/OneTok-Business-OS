import { db, ircTaxRecords } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class IrcRepository {
  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(ircTaxRecords)
      .where(eq(ircTaxRecords.companyId, companyId))
      .orderBy(desc(ircTaxRecords.createdAt));
  }

  async findById(id: string) {
    return db.select().from(ircTaxRecords).where(eq(ircTaxRecords.id, id)).then((r) => r[0] ?? null);
  }

  async create(data: typeof ircTaxRecords.$inferInsert) {
    return db.insert(ircTaxRecords).values(data).returning().then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof ircTaxRecords.$inferInsert>) {
    return db.update(ircTaxRecords).set(data).where(eq(ircTaxRecords.id, id)).returning().then((r) => r[0]);
  }

  async delete(id: string) {
    return db.delete(ircTaxRecords).where(eq(ircTaxRecords.id, id));
  }

  async findByPeriod(companyId: string, filingPeriod: string, filingYear: string) {
    return db
      .select()
      .from(ircTaxRecords)
      .where(
        and(
          eq(ircTaxRecords.companyId, companyId),
          eq(ircTaxRecords.filingPeriod, filingPeriod),
          eq(ircTaxRecords.filingYear, filingYear),
        ),
      )
      .then((r) => r[0] ?? null);
  }
}
