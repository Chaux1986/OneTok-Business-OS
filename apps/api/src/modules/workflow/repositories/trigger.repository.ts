import { db, workflowTriggers } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class WorkflowTriggerRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflowTriggers).where(eq(workflowTriggers.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(workflowTriggers).where(eq(workflowTriggers.companyId, companyId)).orderBy(desc(workflowTriggers.createdAt));
  }
  async findByWorkflowIdInCompany(workflowId: string, companyId: string) {
    return db.select().from(workflowTriggers).where(and(eq(workflowTriggers.workflowId, workflowId), eq(workflowTriggers.companyId, companyId))).orderBy(desc(workflowTriggers.createdAt));
  }
  async create(data: typeof workflowTriggers.$inferInsert) {
    const [row] = await db.insert(workflowTriggers).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof workflowTriggers.$inferInsert>) {
    const [row] = await db.update(workflowTriggers).set(data).where(eq(workflowTriggers.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(workflowTriggers).where(eq(workflowTriggers.id, id)).returning();
    return row ?? null;
  }
}
