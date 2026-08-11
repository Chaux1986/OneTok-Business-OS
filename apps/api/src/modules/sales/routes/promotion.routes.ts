import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreatePromotionDto } from "../dto/promotion.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { extractPagination } from "../../common/pagination.js";

export async function promotionRoutes(app: FastifyInstance) {
  const svc = container.services.promotion;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const pagination = extractPagination(request.query as Record<string, unknown>);
    const result = await svc.list(authUser.companyId, pagination);
    return { success: true, ...result };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("promotions.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePromotionDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("promotions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreatePromotionDto.partial(), request.body);
    const data = await svc.update(id, authUser.companyId, body);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("promotions.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
