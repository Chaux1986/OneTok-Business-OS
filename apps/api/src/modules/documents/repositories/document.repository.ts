import { db, documents } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class DocumentRepository {
  async findById(id: string) {
    const [row] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(documents).where(eq(documents.companyId, companyId)).orderBy(desc(documents.createdAt));
  }
  async findByFolderId(folderId: string) {
    return db.select().from(documents).where(eq(documents.folderId, folderId)).orderBy(desc(documents.createdAt));
  }
  async findByFolderIdInCompany(folderId: string, companyId: string) {
    return db.select().from(documents).where(and(eq(documents.folderId, folderId), eq(documents.companyId, companyId))).orderBy(desc(documents.createdAt));
  }
  async create(data: typeof documents.$inferInsert) {
    const [row] = await db.insert(documents).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof documents.$inferInsert>) {
    const [row] = await db.update(documents).set(data).where(eq(documents.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(documents).where(eq(documents.id, id)).returning();
    return row ?? null;
  }
}
