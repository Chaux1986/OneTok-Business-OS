import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateReceiptDto } from "../dto/invoice.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { CustomerFilterQueryDto } from "../../common/query.dto.js";

export async function receiptRoutes(app: FastifyInstance) {
  const svc = container.services.receipt;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = CustomerFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.customerId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("receipts.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateReceiptDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("receipts.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const data = await svc.void(id, authUser.companyId, authUser.id, body.reason);
    return reply.send({ success: true, data });
  });
}
