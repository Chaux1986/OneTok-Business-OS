import { db, loginSessions } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class LoginSessionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(loginSessions).where(eq(loginSessions.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(loginSessions).where(eq(loginSessions.companyId, companyId)).orderBy(desc(loginSessions.createdAt));
  }
  async create(data: typeof loginSessions.$inferInsert) {
    const [row] = await db.insert(loginSessions).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof loginSessions.$inferInsert>) {
    const [row] = await db.update(loginSessions).set(data).where(eq(loginSessions.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(loginSessions).where(eq(loginSessions.id, id)).returning();
    return row ?? null;
  }
}
