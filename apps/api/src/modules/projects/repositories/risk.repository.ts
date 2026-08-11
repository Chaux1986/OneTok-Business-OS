import { db, projectRisks } from "@onetok/db";
import { eq, desc, and } from "drizzle-orm";

export class RiskRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projectRisks).where(eq(projectRisks.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(projectRisks).where(eq(projectRisks.companyId, companyId)).orderBy(desc(projectRisks.createdAt));
  }
  async findByProjectId(projectId: string) {
    return db.select().from(projectRisks).where(eq(projectRisks.projectId, projectId)).orderBy(desc(projectRisks.createdAt));
  }
  async create(data: typeof projectRisks.$inferInsert) {
    const [row] = await db.insert(projectRisks).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projectRisks.$inferInsert>) {
    const [row] = await db.update(projectRisks).set(data).where(eq(projectRisks.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(projectRisks).where(eq(projectRisks.id, id)).returning();
    return row ?? null;
  }
}
