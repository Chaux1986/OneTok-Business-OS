import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateWorkflowTransitionDto, UpdateWorkflowTransitionDto } from "../dto/transition.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function workflowTransitionRoutes(app: FastifyInstance) {
  const svc = container.services.workflowTransition;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/by-workflow/:workflowId", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { workflowId } = request.params as { workflowId: string };
    const data = await svc.listByWorkflow(workflowId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("workflow_transitions.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateWorkflowTransitionDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("workflow_transitions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateWorkflowTransitionDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("workflow_transitions.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
