import { db, dataSources } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class DataSourceRepository {
  async findById(id: string) {
    const [row] = await db.select().from(dataSources).where(eq(dataSources.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(dataSources).where(eq(dataSources.companyId, companyId)).orderBy(desc(dataSources.createdAt));
  }
  async create(data: typeof dataSources.$inferInsert) {
    const [row] = await db.insert(dataSources).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof dataSources.$inferInsert>) {
    const [row] = await db.update(dataSources).set(data).where(eq(dataSources.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(dataSources).where(eq(dataSources.id, id)).returning();
    return row ?? null;
  }
}
