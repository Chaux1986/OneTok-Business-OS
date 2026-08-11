import { db, projectAssignments } from "@onetok/db";
import { eq, desc, and } from "drizzle-orm";

export class AssignmentRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projectAssignments).where(eq(projectAssignments.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(projectAssignments).where(eq(projectAssignments.companyId, companyId)).orderBy(desc(projectAssignments.createdAt));
  }
  async findByProjectId(projectId: string) {
    return db.select().from(projectAssignments).where(eq(projectAssignments.projectId, projectId)).orderBy(desc(projectAssignments.createdAt));
  }
  async create(data: typeof projectAssignments.$inferInsert) {
    const [row] = await db.insert(projectAssignments).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projectAssignments.$inferInsert>) {
    const [row] = await db.update(projectAssignments).set(data).where(eq(projectAssignments.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(projectAssignments).where(eq(projectAssignments.id, id)).returning();
    return row ?? null;
  }
}
