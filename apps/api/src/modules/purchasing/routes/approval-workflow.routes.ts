import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateApprovalWorkflowDto, UpdateApprovalWorkflowDto, SubmitForApprovalDto, ApproveRejectDto } from "../dto/approval-workflow.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { PendingOnlyQueryDto } from "../../common/query.dto.js";

export async function approvalWorkflowRoutes(app: FastifyInstance) {
  const svc = container.services.approvalWorkflow;

  app.get("/workflows", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.listWorkflows(authUser.companyId);
    return { success: true, data };
  });

  app.get("/workflows/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getWorkflowById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/workflows", { preHandler: [app.authenticate, requirePermission("settings.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateApprovalWorkflowDto.parse(request.body);
    const data = await svc.createWorkflow({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/workflows/:id", { preHandler: [app.authenticate, requirePermission("settings.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateApprovalWorkflowDto.parse(request.body);
    const data = await svc.updateWorkflow(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/workflows/:id", { preHandler: [app.authenticate, requirePermission("settings.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.deleteWorkflow(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.get("/requests", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = PendingOnlyQueryDto.parse(request.query);
    const data = await svc.listRequests(authUser.companyId, query.pendingOnly === "true");
    return { success: true, data };
  });

  app.get("/requests/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getRequestById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/requests", { preHandler: [app.authenticate, requirePermission("settings.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = SubmitForApprovalDto.parse(request.body);
    const data = await svc.submitForApproval({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/requests/:id/action", { preHandler: [app.authenticate, requirePermission("settings.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = ApproveRejectDto.parse(request.body);
    const data = await svc.approveReject({ ...body, requestId: id, userId: authUser.id, companyId: authUser.companyId });
    return reply.send({ success: true, data });
  });
}
