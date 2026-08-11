import { db, queries } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class QueryRepository {
  async findById(id: string) {
    const [row] = await db.select().from(queries).where(eq(queries.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(queries).where(eq(queries.companyId, companyId)).orderBy(desc(queries.createdAt));
  }
  async create(data: typeof queries.$inferInsert) {
    const [row] = await db.insert(queries).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof queries.$inferInsert>) {
    const [row] = await db.update(queries).set(data).where(eq(queries.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(queries).where(eq(queries.id, id)).returning();
    return row ?? null;
  }
}
