import { db, documentFolders } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class DocumentFolderRepository {
  async findById(id: string) {
    const [row] = await db.select().from(documentFolders).where(eq(documentFolders.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(documentFolders).where(eq(documentFolders.companyId, companyId)).orderBy(desc(documentFolders.createdAt));
  }
  async create(data: typeof documentFolders.$inferInsert) {
    const [row] = await db.insert(documentFolders).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof documentFolders.$inferInsert>) {
    const [row] = await db.update(documentFolders).set(data).where(eq(documentFolders.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(documentFolders).where(eq(documentFolders.id, id)).returning();
    return row ?? null;
  }
}
