import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateQuoteDto } from "../dto/invoice.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { StatusCustomerFilterQueryDto } from "../../common/query.dto.js";


export async function quoteRoutes(app: FastifyInstance) {
  const svc = container.services.quote;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = StatusCustomerFilterQueryDto.parse(request.query);
    if (query.customerId) {
      const data = await svc.listByCustomer(query.customerId, authUser.companyId);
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

  app.post("/", { preHandler: [app.authenticate, requirePermission("quotes.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateQuoteDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/accept", { preHandler: [app.authenticate, requirePermission("quotes.accept")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.accept(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("quotes.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.void(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
