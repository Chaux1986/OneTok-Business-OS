import { db, swtBrackets } from "@onetok/db";
import { eq, and, asc } from "drizzle-orm";

export class SwtBracketRepository {
  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(swtBrackets)
      .where(and(eq(swtBrackets.companyId, companyId), eq(swtBrackets.isActive, true)))
      .orderBy(asc(swtBrackets.bracketOrder));
  }

  async findAllByCompanyId(companyId: string) {
    return db
      .select()
      .from(swtBrackets)
      .where(eq(swtBrackets.companyId, companyId))
      .orderBy(asc(swtBrackets.bracketOrder));
  }

  async findById(id: string) {
    return db.select().from(swtBrackets).where(eq(swtBrackets.id, id)).then((r) => r[0] ?? null);
  }

  async create(data: typeof swtBrackets.$inferInsert) {
    return db.insert(swtBrackets).values(data).returning().then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof swtBrackets.$inferInsert>) {
    return db.update(swtBrackets).set(data).where(eq(swtBrackets.id, id)).returning().then((r) => r[0]);
  }

  async delete(id: string) {
    return db.delete(swtBrackets).where(eq(swtBrackets.id, id));
  }
}
