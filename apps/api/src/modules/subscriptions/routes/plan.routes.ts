import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSubscriptionPlanDto, UpdateSubscriptionPlanDto } from "../dto/plan.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function subscriptionPlanRoutes(app: FastifyInstance) {
  const svc = container.services.subscriptionPlan;

  app.get("/", { preHandler: app.authenticate }, async () => {
    const data = await svc.list();
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = await svc.getById(id);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("subscription_plans.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSubscriptionPlanDto.parse(request.body);
    const data = await svc.create(body);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("subscription_plans.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateSubscriptionPlanDto.parse(request.body);
    const data = await svc.update(id, body);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("subscription_plans.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id);
    return reply.send({ success: true, data });
  });
}
