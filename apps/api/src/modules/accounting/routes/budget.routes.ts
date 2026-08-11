import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBudgetDto, UpdateBudgetDto } from "../dto/budget.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function budgetRoutes(app: FastifyInstance) {
  const svc = container.services.budget;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    if (!data) return reply.code(404).send({ success: false, error: "Budget not found" });
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBudgetDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateBudgetDto.parse(request.body);
    const data = await svc.update(id, { ...body, companyId: authUser.companyId });
    if (!data) return reply.code(404).send({ success: false, error: "Budget not found" });
    return { success: true, data };
  });

  app.delete("/:id", { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const deleted = await svc.delete(id, authUser.companyId);
    if (!deleted) return reply.code(404).send({ success: false, error: "Budget not found" });
    return reply.code(204).send();
  });
}
