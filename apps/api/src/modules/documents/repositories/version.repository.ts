import { db, documents, documentVersions } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class DocumentVersionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(documentVersions).where(eq(documentVersions.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(documentVersions).where(and(eq(documentVersions.id, id), eq(documentVersions.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db
      .select({
        id: documentVersions.id,
        documentId: documentVersions.documentId,
        versionNumber: documentVersions.versionNumber,
        storageKey: documentVersions.storageKey,
        fileSize: documentVersions.fileSize,
        uploadedBy: documentVersions.uploadedBy,
        notes: documentVersions.notes,
        createdAt: documentVersions.createdAt,
      })
      .from(documentVersions)
      .innerJoin(documents, eq(documentVersions.documentId, documents.id))
      .where(eq(documents.companyId, companyId))
      .orderBy(desc(documentVersions.createdAt));
  }
  async findByDocumentId(documentId: string) {
    return db.select().from(documentVersions).where(eq(documentVersions.documentId, documentId)).orderBy(desc(documentVersions.createdAt));
  }
  async findByDocumentIdInCompany(documentId: string, companyId: string) {
    return db.select().from(documentVersions).where(and(eq(documentVersions.documentId, documentId), eq(documentVersions.companyId, companyId))).orderBy(desc(documentVersions.createdAt));
  }
  async create(data: typeof documentVersions.$inferInsert) {
    const [row] = await db.insert(documentVersions).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof documentVersions.$inferInsert>) {
    const [row] = await db.update(documentVersions).set(data).where(eq(documentVersions.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(documentVersions).where(eq(documentVersions.id, id)).returning();
    return row ?? null;
  }
}
