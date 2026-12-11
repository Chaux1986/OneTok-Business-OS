import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateCollectionDto, UpdateCollectionDto } from "../dto/collection.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { StatusFilterQueryDto } from "../../common/query.dto.js";

export async function collectionRoutes(app: FastifyInstance) {
  const svc = container.services.collection;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = StatusFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.status);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("collections.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateCollectionDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("collections.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateCollectionDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("collections.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/:id/complete", { preHandler: [app.authenticate, requirePermission("collections.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.markCompleted(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
