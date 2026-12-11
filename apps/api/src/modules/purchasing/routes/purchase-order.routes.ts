import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreatePurchaseOrderDto } from "../dto/purchase.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { SupplierFilterQueryDto } from "../../common/query.dto.js";


export async function purchaseOrderRoutes(app: FastifyInstance) {
  const svc = container.services.purchaseOrder;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = SupplierFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.supplierId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("purchase_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePurchaseOrderDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/confirm", { preHandler: [app.authenticate, requirePermission("purchase_orders.confirm")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "confirmed", authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/cancel", { preHandler: [app.authenticate, requirePermission("purchase_orders.cancel")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "cancelled", authUser.companyId);
    return reply.send({ success: true, data });
  });
}
