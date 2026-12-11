import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateInvoiceDto } from "../dto/invoice.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { extractPagination } from "../../common/pagination.js";
import { CustomerFilterQueryDto } from "../../common/query.dto.js";


export async function invoiceRoutes(app: FastifyInstance) {
  const svc = container.services.invoice;
  const notifSvc = container.services.notification;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("invoices.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateInvoiceDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, userId: authUser.id });
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: "invoice.created",
      title: "Invoice created",
      message: `Invoice #${data.number} for $${data.total} created`,
      link: `/invoices/${data.id}`,
    });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/post", { preHandler: [app.authenticate, requirePermission("invoices.post")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.post(id, authUser.companyId, authUser.id);
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: "invoice.posted",
      title: "Invoice posted",
      message: `Invoice #${data.number} has been posted`,
      link: `/invoices/${data.id}`,
    });
    return reply.send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("invoices.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const data = await svc.void(id, authUser.companyId, authUser.id, body.reason);
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: "invoice.voided",
      title: "Invoice voided",
      message: `Invoice #${data.number} has been voided`,
      link: `/invoices/${data.id}`,
    });
    return reply.send({ success: true, data });
  });
}
