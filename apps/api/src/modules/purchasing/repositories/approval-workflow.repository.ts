import {
  db,
  approvalWorkflows,
  approvalWorkflowSteps,
  approvalRequests,
  approvalRequestActions,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
} from "drizzle-orm";

export class ApprovalWorkflowRepository {

  // --- Workflows ---

  async findWorkflowById(id: string) {
    const [row] = await db.select().from(approvalWorkflows).where(eq(approvalWorkflows.id, id)).limit(1);
    return row ?? null;
  }

  async findWorkflowsByCompanyId(companyId: string) {
    return db.select().from(approvalWorkflows).where(eq(approvalWorkflows.companyId, companyId)).orderBy(desc(approvalWorkflows.createdAt));
  }

  async findWorkflowsByDocumentType(companyId: string, documentType: string) {
    return db.select().from(approvalWorkflows).where(
      and(eq(approvalWorkflows.companyId, companyId), eq(approvalWorkflows.documentType, documentType)),
    );
  }

  async createWorkflow(data: typeof approvalWorkflows.$inferInsert) {
    const [row] = await db.insert(approvalWorkflows).values(data).returning();
    return row;
  }

  async updateWorkflow(id: string, data: Partial<typeof approvalWorkflows.$inferInsert>) {
    const [row] = await db.update(approvalWorkflows).set(data).where(eq(approvalWorkflows.id, id)).returning();
    return row ?? null;
  }

  async deleteWorkflow(id: string) {
    await db.delete(approvalWorkflows).where(eq(approvalWorkflows.id, id));
  }

  // --- Workflow Steps ---

  async findStepsByWorkflowId(workflowId: string) {
    return db.select().from(approvalWorkflowSteps).where(eq(approvalWorkflowSteps.workflowId, workflowId)).orderBy(approvalWorkflowSteps.stepOrder);
  }

  async createStep(data: typeof approvalWorkflowSteps.$inferInsert) {
    const [row] = await db.insert(approvalWorkflowSteps).values(data).returning();
    return row;
  }

  async deleteStepsByWorkflowId(workflowId: string) {
    await db.delete(approvalWorkflowSteps).where(eq(approvalWorkflowSteps.workflowId, workflowId));
  }

  // --- Approval Requests ---

  async findRequestById(id: string) {
    const [row] = await db.select().from(approvalRequests).where(eq(approvalRequests.id, id)).limit(1);
    return row ?? null;
  }

  async findRequestsByCompanyId(companyId: string) {
    return db.select().from(approvalRequests).where(eq(approvalRequests.companyId, companyId)).orderBy(desc(approvalRequests.createdAt));
  }

  async findPendingRequestsByCompanyId(companyId: string) {
    return db.select().from(approvalRequests).where(
      and(eq(approvalRequests.companyId, companyId), eq(approvalRequests.status, "pending")),
    ).orderBy(desc(approvalRequests.createdAt));
  }

  async findRequestsByDocumentId(documentType: string, documentId: string) {
    return db.select().from(approvalRequests).where(
      and(eq(approvalRequests.documentType, documentType), eq(approvalRequests.documentId, documentId)),
    );
  }

  async createRequest(data: typeof approvalRequests.$inferInsert) {
    const [row] = await db.insert(approvalRequests).values(data).returning();
    return row;
  }

  async updateRequest(id: string, data: Partial<typeof approvalRequests.$inferInsert>) {
    const [row] = await db.update(approvalRequests).set(data).where(eq(approvalRequests.id, id)).returning();
    return row ?? null;
  }

  // --- Request Actions ---

  async findActionsByRequestId(requestId: string) {
    return db.select().from(approvalRequestActions).where(eq(approvalRequestActions.requestId, requestId)).orderBy(approvalRequestActions.stepOrder);
  }

  async createAction(data: typeof approvalRequestActions.$inferInsert) {
    const [row] = await db.insert(approvalRequestActions).values(data).returning();
    return row;
  }
}
