import { db, securityIncidents } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SecurityIncidentRepository {
  async findById(id: string) {
    const [row] = await db.select().from(securityIncidents).where(eq(securityIncidents.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(securityIncidents).where(eq(securityIncidents.companyId, companyId)).orderBy(desc(securityIncidents.createdAt));
  }
  async create(data: typeof securityIncidents.$inferInsert) {
    const [row] = await db.insert(securityIncidents).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof securityIncidents.$inferInsert>) {
    const [row] = await db.update(securityIncidents).set(data).where(eq(securityIncidents.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(securityIncidents).where(eq(securityIncidents.id, id)).returning();
    return row ?? null;
  }
}
