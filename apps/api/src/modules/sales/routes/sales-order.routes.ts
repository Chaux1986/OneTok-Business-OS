import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSalesOrderDto } from "../dto/sales.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { CustomerFilterQueryDto } from "../../common/query.dto.js";


export async function salesOrderRoutes(app: FastifyInstance) {
  const svc = container.services.salesOrder;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("sales_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSalesOrderDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/confirm", { preHandler: [app.authenticate, requirePermission("sales_orders.confirm")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "confirmed", authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/cancel", { preHandler: [app.authenticate, requirePermission("sales_orders.cancel")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "cancelled", authUser.companyId);
    return reply.send({ success: true, data });
  });
}
