import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreatePayRunDto } from "../dto/payroll.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function payRunRoutes(app: FastifyInstance) {
  const svc = container.services.payRun;
  const notifSvc = container.services.notification;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("pay_runs.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePayRunDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: "payrun.created",
      title: "Pay run created",
      message: `Pay run ${data.name || data.number} created`,
      link: `/payroll/pay-runs/${data.id}`,
    });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/approve", { preHandler: [app.authenticate, requirePermission("pay_runs.approve")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.approve(id, authUser.companyId);
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: "payrun.approved",
      title: "Pay run approved",
      message: `Pay run ${data.name || data.number} approved`,
      link: `/payroll/pay-runs/${id}`,
    });
    return reply.send({ success: true, data });
  });

  app.post("/:id/process", { preHandler: [app.authenticate, requirePermission("pay_runs.process")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.process(id, authUser.companyId);
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: "payrun.processed",
      title: "Pay run processed",
      message: `Pay run ${data.name || data.number} processed`,
      link: `/payroll/pay-runs/${id}`,
    });
    return reply.send({ success: true, data });
  });
}
