import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateIntegrationCredentialDto, UpdateIntegrationCredentialDto } from "../dto/credential.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function integrationCredentialRoutes(app: FastifyInstance) {
  const svc = container.services.integrationCredential;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/by-integration/:integrationId", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { integrationId } = request.params as { integrationId: string };
    const data = await svc.listByIntegration(integrationId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("integration_credentials.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateIntegrationCredentialDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("integration_credentials.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateIntegrationCredentialDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("integration_credentials.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.delete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
