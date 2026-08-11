import { db, backupJobs } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class BackupJobRepository {
  async findById(id: string) {
    const [row] = await db.select().from(backupJobs).where(eq(backupJobs.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(backupJobs).where(eq(backupJobs.companyId, companyId)).orderBy(desc(backupJobs.createdAt));
  }
  async create(data: typeof backupJobs.$inferInsert) {
    const [row] = await db.insert(backupJobs).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof backupJobs.$inferInsert>) {
    const [row] = await db.update(backupJobs).set(data).where(eq(backupJobs.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(backupJobs).where(eq(backupJobs.id, id)).returning();
    return row ?? null;
  }
}
