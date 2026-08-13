import { db, workflowApprovalRequests } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class WorkflowApprovalRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workflowApprovalRequests).where(eq(workflowApprovalRequests.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(workflowApprovalRequests).where(and(eq(workflowApprovalRequests.id, id), eq(workflowApprovalRequests.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findPendingByRunId(runId: string) {
    const [row] = await db.select().from(workflowApprovalRequests).where(and(eq(workflowApprovalRequests.runId, runId), eq(workflowApprovalRequests.status, "pending"))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(workflowApprovalRequests).where(eq(workflowApprovalRequests.companyId, companyId)).orderBy(desc(workflowApprovalRequests.createdAt));
  }
  async create(data: typeof workflowApprovalRequests.$inferInsert) {
    const [row] = await db.insert(workflowApprovalRequests).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof workflowApprovalRequests.$inferInsert>) {
    const [row] = await db.update(workflowApprovalRequests).set(data).where(eq(workflowApprovalRequests.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(workflowApprovalRequests).where(eq(workflowApprovalRequests.id, id)).returning();
    return row ?? null;
  }
}
