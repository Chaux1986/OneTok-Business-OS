import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateCustomerPriceDto } from "../dto/customer-pricing.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { extractPagination } from "../../common/pagination.js";
import { CustomerFilterQueryDto } from "../../common/query.dto.js";

export async function customerPricingRoutes(app: FastifyInstance) {
  const svc = container.services.customerPricing;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = CustomerFilterQueryDto.parse(request.query);
    if (query.customerId) {
      const data = await svc.listByCustomer(query.customerId, authUser.companyId);
      return { success: true, data };
    }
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

  app.post("/", { preHandler: [app.authenticate, requirePermission("customer_pricing.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateCustomerPriceDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("customer_pricing.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateCustomerPriceDto.partial(), request.body);
    const data = await svc.update(id, authUser.companyId, body);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("customer_pricing.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
