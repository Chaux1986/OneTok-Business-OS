import { db, workflows, workflowSteps } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class WorkflowStepRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflowSteps).where(eq(workflowSteps.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(workflowSteps).where(and(eq(workflowSteps.id, id), eq(workflowSteps.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByWorkflowIdInCompany(workflowId: string, companyId: string) {
    return db.select().from(workflowSteps).where(and(eq(workflowSteps.workflowId, workflowId), eq(workflowSteps.companyId, companyId))).orderBy(desc(workflowSteps.createdAt));
  }
  async findByCompanyId(companyId: string) {
    return db
      .select({
        id: workflowSteps.id,
        workflowId: workflowSteps.workflowId,
        name: workflowSteps.name,
        stepOrder: workflowSteps.stepOrder,
        actionType: workflowSteps.actionType,
        config: workflowSteps.config,
        isActive: workflowSteps.isActive,
        createdAt: workflowSteps.createdAt,
      })
      .from(workflowSteps)
      .innerJoin(workflows, eq(workflowSteps.workflowId, workflows.id))
      .where(eq(workflows.companyId, companyId))
      .orderBy(desc(workflowSteps.createdAt));
  }
  async findByWorkflowId(workflowId: string) {
    return db.select().from(workflowSteps).where(eq(workflowSteps.workflowId, workflowId)).orderBy(desc(workflowSteps.createdAt));
  }
  async create(data: typeof workflowSteps.$inferInsert) {
    const [row] = await db.insert(workflowSteps).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof workflowSteps.$inferInsert>) {
    const [row] = await db.update(workflowSteps).set(data).where(eq(workflowSteps.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(workflowSteps).where(eq(workflowSteps.id, id)).returning();
    return row ?? null;
  }
}
