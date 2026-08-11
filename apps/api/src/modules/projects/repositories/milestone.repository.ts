import { db, projects, projectMilestones } from "@onetok/db";
import { eq, desc, and, inArray } from "drizzle-orm";

export class MilestoneRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projectMilestones).where(eq(projectMilestones.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db
      .select()
      .from(projectMilestones)
      .where(
        and(
          eq(projectMilestones.id, id),
          inArray(
            projectMilestones.projectId,
            db.select({ id: projects.id }).from(projects).where(eq(projects.companyId, companyId)),
          ),
        ),
      )
      .limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(projectMilestones)
      .where(
        inArray(
          projectMilestones.projectId,
          db.select({ id: projects.id }).from(projects).where(eq(projects.companyId, companyId)),
        ),
      )
      .orderBy(desc(projectMilestones.createdAt));
  }
  async findByProjectId(projectId: string) {
    return db
      .select()
      .from(projectMilestones)
      .where(eq(projectMilestones.projectId, projectId))
      .orderBy(desc(projectMilestones.createdAt));
  }
  async create(data: typeof projectMilestones.$inferInsert) {
    const [row] = await db.insert(projectMilestones).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projectMilestones.$inferInsert>) {
    const [row] = await db.update(projectMilestones).set(data).where(eq(projectMilestones.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(projectMilestones).where(eq(projectMilestones.id, id)).returning();
    return row ?? null;
  }
}
