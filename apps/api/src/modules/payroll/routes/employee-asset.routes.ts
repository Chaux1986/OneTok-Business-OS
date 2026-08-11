import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateEmployeeAssetDto } from "../dto/employee-asset.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function employeeAssetRoutes(app: FastifyInstance) {
  const svc = container.services.employeeAsset;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/employee/:employeeId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { employeeId } = request.params as { employeeId: string };
    const data = await svc.listByEmployee(employeeId, authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("assets_assigned.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateEmployeeAssetDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/return", { preHandler: [app.authenticate, requirePermission("assets_assigned.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.returnAsset(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("assets_assigned.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
