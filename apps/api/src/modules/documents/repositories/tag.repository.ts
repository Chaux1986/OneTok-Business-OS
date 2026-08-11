import { db, documentTags } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class DocumentTagRepository {
  async findById(id: string) {
    const [row] = await db.select().from(documentTags).where(eq(documentTags.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(documentTags).where(eq(documentTags.companyId, companyId)).orderBy(desc(documentTags.createdAt));
  }
  async create(data: typeof documentTags.$inferInsert) {
    const [row] = await db.insert(documentTags).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof documentTags.$inferInsert>) {
    const [row] = await db.update(documentTags).set(data).where(eq(documentTags.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(documentTags).where(eq(documentTags.id, id)).returning();
    return row ?? null;
  }
}
