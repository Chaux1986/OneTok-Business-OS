import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { AdvanceRunDto, CancelRunDto } from "../dto/engine.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { RunStatusQueryDto } from "../../common/query.dto.js";

export async function workflowRunRoutes(app: FastifyInstance) {
  const svc = container.services.workflowEngine;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = RunStatusQueryDto.parse(request.query);
    const data = await svc.listRuns(authUser.companyId, query.status);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getRun(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/advance", { preHandler: [app.authenticate, requirePermission("workflows.execute")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = AdvanceRunDto.parse(request.body ?? {});
    const data = await svc.advance(id, authUser.companyId, authUser.id, body.payload);
    return reply.send({ success: true, data });
  });

  app.post("/:id/cancel", { preHandler: [app.authenticate, requirePermission("workflows.execute")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CancelRunDto.parse(request.body ?? {});
    const data = await svc.cancel(id, authUser.companyId, authUser.id);
    return reply.send({ success: true, data });
  });
}
