import {
  db,
  collections,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
} from "drizzle-orm";

export class CollectionRepository {

  async findById(id: string) {
    const [row] = await db.select().from(collections).where(eq(collections.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(collections).where(eq(collections.companyId, companyId)).orderBy(desc(collections.createdAt));
  }

  async findByStatus(companyId: string, status: string) {
    return db.select().from(collections).where(
      and(eq(collections.companyId, companyId), eq(collections.status, status)),
    ).orderBy(desc(collections.createdAt));
  }

  async create(data: typeof collections.$inferInsert) {
    const [row] = await db.insert(collections).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof collections.$inferInsert>) {
    const [row] = await db.update(collections).set(data).where(eq(collections.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(collections).where(eq(collections.id, id));
  }
}
