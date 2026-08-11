import { db, departments } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class DepartmentRepository {
  async findById(id: string) {
    const [dept] = await db.select().from(departments).where(eq(departments.id, id)).limit(1);
    return dept ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(departments).where(eq(departments.companyId, companyId));
  }

  async findChildren(parentId: string) {
    return db.select().from(departments).where(eq(departments.parentId, parentId));
  }

  async create(data: typeof departments.$inferInsert) {
    const [dept] = await db.insert(departments).values(data).returning();
    return dept;
  }

  async update(id: string, data: Partial<typeof departments.$inferInsert>) {
    const [dept] = await db.update(departments).set(data).where(eq(departments.id, id)).returning();
    return dept ?? null;
  }

  async delete(id: string) {
    await db.delete(departments).where(eq(departments.id, id));
  }
}
