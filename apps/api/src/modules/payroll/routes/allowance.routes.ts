import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateAllowanceDto } from "../dto/allowance.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { EmployeeFilterQueryDto } from "../../common/query.dto.js";

export async function allowanceRoutes(app: FastifyInstance) {
  const svc = container.services.allowance;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = EmployeeFilterQueryDto.parse(request.query);
    if (query.employeeId) return { success: true, data: await svc.listByEmployee(query.employeeId, authUser.companyId) };
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("allowances.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateAllowanceDto.parse(request.body);
    const data = await svc.create(body, authUser.companyId);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("allowances.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateAllowanceDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("allowances.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
