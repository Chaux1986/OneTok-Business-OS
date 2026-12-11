import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSubscriptionDto, UpdateSubscriptionDto } from "../dto/subscription.dto.js";
import { ChangePlanDto, CancelSubscriptionDto } from "../dto/billing-engine.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { UsagePeriodQueryDto } from "../../common/query.dto.js";

export async function subscriptionRoutes(app: FastifyInstance) {
  const svc = container.services.subscription;
  const engine = container.services.billingEngine;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/by-plan/:planId", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { planId } = request.params as { planId: string };
    const data = await svc.listByPlan(planId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("subscriptions.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSubscriptionDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("subscriptions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateSubscriptionDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/change-plan", { preHandler: [app.authenticate, requirePermission("subscriptions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = ChangePlanDto.parse(request.body);
    const data = await engine.changePlan(id, body.planId, authUser.companyId, authUser.id);
    return reply.send({ success: true, data });
  });

  app.post("/:id/renew", { preHandler: [app.authenticate, requirePermission("subscriptions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await engine.renew(id, authUser.companyId, authUser.id);
    return reply.send({ success: true, data });
  });

  app.post("/:id/cancel", { preHandler: [app.authenticate, requirePermission("subscriptions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CancelSubscriptionDto.parse(request.body);
    const data = await engine.cancelSubscription(id, authUser.companyId, authUser.id, body.reason);
    return reply.send({ success: true, data });
  });

  app.get("/:id/usage-summary", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const query = UsagePeriodQueryDto.parse(request.query);
    const data = await engine.usageSummary(id, authUser.companyId, query.period);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("subscriptions.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
