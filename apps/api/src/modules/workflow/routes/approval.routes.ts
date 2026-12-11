import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateWorkflowApprovalDto, UpdateWorkflowApprovalDto } from "../dto/approval.dto.js";
import { DecideApprovalDto } from "../dto/engine.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function workflowApprovalRoutes(app: FastifyInstance) {
  const svc = container.services.workflowApproval;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("workflow_approvals.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateWorkflowApprovalDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/decide", { preHandler: [app.authenticate, requirePermission("workflow_approvals.approve")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = DecideApprovalDto.parse(request.body);
    const data = await container.services.workflowEngine.decide(
      id,
      authUser.companyId,
      authUser.id,
      body.decision,
      body.comments,
    );
    return reply.send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("workflow_approvals.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateWorkflowApprovalDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("workflow_approvals.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
