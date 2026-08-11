import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateEftPaymentDto, UpdateEftPaymentDto } from "../dto/eft-payment.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function eftPaymentRoutes(app: FastifyInstance) {
  const svc = container.services.eftPayment;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("eft_payments.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateEftPaymentDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("eft_payments.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateEftPaymentDto.parse(request.body);
    const data = await svc.update(id, { ...body, companyId: authUser.companyId });
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("eft_payments.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/:id/generate", { preHandler: [app.authenticate, requirePermission("eft_payments.generate")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.generateFile(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
