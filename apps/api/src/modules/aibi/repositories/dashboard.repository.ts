import { db, dashboards } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class BiDashboardRepository {
  async findById(id: string) {
    const [row] = await db.select().from(dashboards).where(eq(dashboards.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(dashboards).where(eq(dashboards.companyId, companyId)).orderBy(desc(dashboards.createdAt));
  }
  async create(data: typeof dashboards.$inferInsert) {
    const [row] = await db.insert(dashboards).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof dashboards.$inferInsert>) {
    const [row] = await db.update(dashboards).set(data).where(eq(dashboards.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(dashboards).where(eq(dashboards.id, id)).returning();
    return row ?? null;
  }
}
