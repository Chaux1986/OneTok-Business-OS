import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateWorkflowDto, UpdateWorkflowDto } from "../dto/workflow.dto.js";
import { RunWorkflowDto } from "../dto/engine.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function workflowRoutes(app: FastifyInstance) {
  const svc = container.services.workflow;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("workflows.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateWorkflowDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/run", { preHandler: [app.authenticate, requirePermission("workflows.execute")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = RunWorkflowDto.parse(request.body);
    const data = await container.services.workflowEngine.start(
      id,
      body.entityType,
      body.entityId,
      authUser.id,
      authUser.companyId,
      body.payload,
    );
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("workflows.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateWorkflowDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("workflows.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
