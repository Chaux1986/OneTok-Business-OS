import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateOvertimeDto } from "../dto/overtime.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { EmployeeFilterQueryDto } from "../../common/query.dto.js";

export async function overtimeRoutes(app: FastifyInstance) {
  const svc = container.services.overtime;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = EmployeeFilterQueryDto.parse(request.query);
    if (query.employeeId) return { success: true, data: await svc.listByEmployee(query.employeeId, authUser.companyId) };
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("overtime.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateOvertimeDto.parse(request.body);
    const data = await svc.create(body, authUser.companyId);
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/approve", { preHandler: [app.authenticate, requirePermission("overtime.approve")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.approve(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("overtime.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
