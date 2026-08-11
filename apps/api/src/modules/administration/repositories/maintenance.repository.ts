import { db, maintenanceLogs } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class MaintenanceLogRepository {
  async findById(id: string) {
    const [row] = await db.select().from(maintenanceLogs).where(eq(maintenanceLogs.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(maintenanceLogs).where(eq(maintenanceLogs.companyId, companyId)).orderBy(desc(maintenanceLogs.createdAt));
  }
  async create(data: typeof maintenanceLogs.$inferInsert) {
    const [row] = await db.insert(maintenanceLogs).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof maintenanceLogs.$inferInsert>) {
    const [row] = await db.update(maintenanceLogs).set(data).where(eq(maintenanceLogs.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(maintenanceLogs).where(eq(maintenanceLogs.id, id)).returning();
    return row ?? null;
  }
}
