import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { CreatePipelineDto, CreatePipelineStageDto, MoveLeadDto } from "../dto/pipeline.dto.js";

export async function pipelineRoutes(app: FastifyInstance) {
  const svc = container.services.pipeline;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("pipelines.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePipelineDto.parse(request.body);
    const data = await svc.createPipeline({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/move-lead", { preHandler: [app.authenticate, requirePermission("leads.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { leadId, stageId } = MoveLeadDto.parse(request.body);
    const data = await svc.moveLead(leadId, stageId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/stages", { preHandler: [app.authenticate, requirePermission("pipelines.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CreatePipelineStageDto.parse(request.body);
    const data = await svc.addStage({ ...body, pipelineId: id, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });
}
