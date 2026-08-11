import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function pipelineRoutes(app: FastifyInstance) {
  const svc = container.services.pipeline;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("pipelines.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = request.body as { name: string; description?: string };
    const data = await svc.createPipeline({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/move-lead", { preHandler: [app.authenticate, requirePermission("leads.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { leadId, stageId } = request.body as { leadId: string; stageId: string };
    const data = await svc.moveLead(leadId, stageId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/stages", { preHandler: [app.authenticate, requirePermission("pipelines.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = request.body as { name: string; color?: string; sortOrder?: number };
    const data = await svc.addStage({ ...body, pipelineId: id, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });
}
