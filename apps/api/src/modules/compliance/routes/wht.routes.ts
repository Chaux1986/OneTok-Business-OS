import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateWhtRecordDto } from "../dto/wht.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function whtRoutes(app: FastifyInstance) {
  const svc = container.services.wht;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("wht.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateWhtRecordDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("wht.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
