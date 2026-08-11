import { db, documentShares } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class DocumentShareRepository {
  async findById(id: string) {
    const [row] = await db.select().from(documentShares).where(eq(documentShares.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(documentShares).where(eq(documentShares.companyId, companyId)).orderBy(desc(documentShares.createdAt));
  }
  async findByDocumentId(documentId: string) {
    return db.select().from(documentShares).where(eq(documentShares.documentId, documentId)).orderBy(desc(documentShares.createdAt));
  }
  async findByDocumentIdInCompany(documentId: string, companyId: string) {
    return db.select().from(documentShares).where(and(eq(documentShares.documentId, documentId), eq(documentShares.companyId, companyId))).orderBy(desc(documentShares.createdAt));
  }
  async create(data: typeof documentShares.$inferInsert) {
    const [row] = await db.insert(documentShares).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof documentShares.$inferInsert>) {
    const [row] = await db.update(documentShares).set(data).where(eq(documentShares.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(documentShares).where(eq(documentShares.id, id)).returning();
    return row ?? null;
  }
}
