import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBillingInvoiceDto, UpdateBillingInvoiceDto } from "../dto/invoice.dto.js";
import { GenerateInvoiceDto, RecordPaymentDto } from "../dto/billing-engine.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function billingInvoiceRoutes(app: FastifyInstance) {
  const svc = container.services.billingInvoice;
  const engine = container.services.billingEngine;

  app.post("/renewals/process", { preHandler: [app.authenticate, requirePermission("billing.renewals.process")] }, async (request) => {
    const data = await engine.processDueRenewals();
    return { success: true, data };
  });

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/by-subscription/:subscriptionId", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { subscriptionId } = request.params as { subscriptionId: string };
    const data = await svc.listBySubscription(subscriptionId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/:id/lines", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await engine.invoiceLines(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/generate", { preHandler: [app.authenticate, requirePermission("billing_invoices.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = GenerateInvoiceDto.parse(request.body);
    const data = await engine.generateInvoice(body.subscriptionId, authUser.companyId, authUser.id, {
      period: body.period,
      dueDays: body.dueDays,
    });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/record-payment", { preHandler: [app.authenticate, requirePermission("payments.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = RecordPaymentDto.parse(request.body);
    const data = await engine.recordPayment(id, authUser.companyId, authUser.id, {
      amount: body.amount,
      method: body.method,
      reference: body.reference,
    });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("billing_invoices.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBillingInvoiceDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("billing_invoices.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateBillingInvoiceDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("billing_invoices.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
