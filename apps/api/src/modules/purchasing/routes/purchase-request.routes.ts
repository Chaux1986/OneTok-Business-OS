import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreatePurchaseRequestDto } from "../dto/purchase-request.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { StatusFilterQueryDto } from "../../common/query.dto.js";

export async function purchaseRequestRoutes(app: FastifyInstance) {
  const svc = container.services.purchaseRequest;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = StatusFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.status);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("purchase_requests.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePurchaseRequestDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/approve", { preHandler: [app.authenticate, requirePermission("purchase_requests.approve")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "approved", authUser.companyId, authUser.id);
    return reply.send({ success: true, data });
  });

  app.post("/:id/reject", { preHandler: [app.authenticate, requirePermission("purchase_requests.reject")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "rejected", authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("purchase_requests.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
