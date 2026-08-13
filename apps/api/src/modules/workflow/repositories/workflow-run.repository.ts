import { db, workflowRuns } from "@onetok/db";
import { eq, and, desc, inArray } from "drizzle-orm";

export class WorkflowRunRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflowRuns).where(eq(workflowRuns.id, id)).limit(1);
    return row ?? null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(workflowRuns).where(and(eq(workflowRuns.id, id), eq(workflowRuns.companyId, companyId))).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string, status?: string) {
    const where = status ? and(eq(workflowRuns.companyId, companyId), eq(workflowRuns.status, status)) : eq(workflowRuns.companyId, companyId);
    return db.select().from(workflowRuns).where(where).orderBy(desc(workflowRuns.createdAt));
  }

  async findActiveByWorkflowAndEntity(workflowId: string, entityType: string, entityId: string) {
    const [row] = await db
      .select()
      .from(workflowRuns)
      .where(
        and(
          eq(workflowRuns.workflowId, workflowId),
          eq(workflowRuns.entityType, entityType),
          eq(workflowRuns.entityId, entityId),
          inArray(workflowRuns.status, ["running", "waiting_approval"]),
        ),
      )
      .limit(1);
    return row ?? null;
  }

  async create(data: typeof workflowRuns.$inferInsert) {
    const [row] = await db.insert(workflowRuns).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof workflowRuns.$inferInsert>) {
    const [row] = await db.update(workflowRuns).set(data).where(eq(workflowRuns.id, id)).returning();
    return row ?? null;
  }
}
