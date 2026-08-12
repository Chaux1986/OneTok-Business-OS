import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSupplierPaymentDto } from "../dto/bill.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function supplierPaymentRoutes(app: FastifyInstance) {
  const svc = container.services.supplierPayment;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/supplier/:supplierId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { supplierId } = request.params as { supplierId: string };
    const data = await svc.listBySupplier(supplierId, authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("supplier_payments.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSupplierPaymentDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("supplier_payments.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const data = await svc.void(id, authUser.companyId, authUser.id, body.reason);
    return reply.send({ success: true, data });
  });
}
