import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateRfqDto, CreateRfqResponseDto } from "../dto/rfq.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function rfqRoutes(app: FastifyInstance) {
  const svc = container.services.rfq;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("rfqs.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateRfqDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/send", { preHandler: [app.authenticate, requirePermission("rfqs.send")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "sent", authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/award", { preHandler: [app.authenticate, requirePermission("rfqs.award")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "awarded", authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/responses", { preHandler: [app.authenticate, requirePermission("rfqs.respond")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateRfqResponseDto.parse(request.body);
    const data = await svc.submitResponse({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("rfqs.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
