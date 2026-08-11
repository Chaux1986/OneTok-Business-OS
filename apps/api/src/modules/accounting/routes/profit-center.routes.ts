import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { z } from "zod";

const CreateDto = z.object({ code: z.string().min(1).max(20), name: z.string().min(1).max(255), description: z.string().optional() });
const UpdateDto = z.object({ name: z.string().optional(), description: z.string().optional(), isActive: z.boolean().optional() });

export async function profitCenterRoutes(app: FastifyInstance) {
  const svc = container.services.profitCenter;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    return { success: true, data: await svc.list(authUser.companyId) };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    return { success: true, data: await svc.getById(id, authUser.companyId) };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("profit_centers.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("profit_centers.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateDto.parse(request.body);
    const data = await svc.update(id, authUser.companyId, body);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("profit_centers.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
