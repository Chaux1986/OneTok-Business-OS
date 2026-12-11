import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBillDto } from "../dto/bill.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { StatusSupplierFilterQueryDto } from "../../common/query.dto.js";


export async function billRoutes(app: FastifyInstance) {
  const svc = container.services.bill;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = StatusSupplierFilterQueryDto.parse(request.query);
    if (query.supplierId) {
      const data = await svc.listBySupplier(query.supplierId, authUser.companyId);
      return { success: true, data };
    }
    const data = await svc.list(authUser.companyId, { status: query.status });
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("bills.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBillDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/post", { preHandler: [app.authenticate, requirePermission("bills.post")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.post(id, authUser.companyId, authUser.id);
    return reply.send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("bills.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const data = await svc.void(id, authUser.companyId, authUser.id, body.reason);
    return reply.send({ success: true, data });
  });
}
