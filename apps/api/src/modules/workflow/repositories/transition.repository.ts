import { db, workflows, workflowTransitions } from "@onetok/db";
import { eq, and, desc, asc } from "drizzle-orm";

export class WorkflowTransitionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflowTransitions).where(eq(workflowTransitions.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const rows = await db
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
      .where(and(eq(workflowTransitions.id, id), eq(workflows.companyId, companyId)))
      .limit(1);
    return rows[0] ?? null;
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
  async findByWorkflowIdInCompany(workflowId: string, companyId: string) {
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
      .where(and(eq(workflowTransitions.workflowId, workflowId), eq(workflows.companyId, companyId)))
      .orderBy(desc(workflowTransitions.createdAt));
  }
  async findTransitionsFromStep(workflowId: string, fromStepId: string) {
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
      .where(and(eq(workflowTransitions.workflowId, workflowId), eq(workflowTransitions.fromStepId, fromStepId)))
      .orderBy(asc(workflowTransitions.createdAt));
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
