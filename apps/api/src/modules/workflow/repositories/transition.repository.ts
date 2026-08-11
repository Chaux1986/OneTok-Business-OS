import { db, workflows, workflowTransitions } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class WorkflowTransitionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflowTransitions).where(eq(workflowTransitions.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db
      .select({
        id: workflowTransitions.id,
        workflowId: workflowTransitions.workflowId,
        fromStepId: workflowTransitions.fromStepId,
        toStepId: workflowTransitions.toStepId,
        condition: workflowTransitions.condition,
        createdAt: workflowTransitions.createdAt,
      })
      .from(workflowTransitions)
      .innerJoin(workflows, eq(workflowTransitions.workflowId, workflows.id))
      .where(eq(workflows.companyId, companyId))
      .orderBy(desc(workflowTransitions.createdAt));
  }
  async findByWorkflowId(workflowId: string) {
    return db.select().from(workflowTransitions).where(eq(workflowTransitions.workflowId, workflowId)).orderBy(desc(workflowTransitions.createdAt));
  }
  async create(data: typeof workflowTransitions.$inferInsert) {
    const [row] = await db.insert(workflowTransitions).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof workflowTransitions.$inferInsert>) {
    const [row] = await db.update(workflowTransitions).set(data).where(eq(workflowTransitions.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(workflowTransitions).where(eq(workflowTransitions.id, id)).returning();
    return row ?? null;
  }
}
