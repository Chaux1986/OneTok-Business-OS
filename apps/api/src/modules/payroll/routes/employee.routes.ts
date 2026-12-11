import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateEmployeeDto, TerminateEmployeeDto } from "../dto/payroll.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { extractPagination } from "../../common/pagination.js";


export async function employeeRoutes(app: FastifyInstance) {
  const svc = container.services.employee;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const pagination = extractPagination(request.query as Record<string, unknown>);
    const result = await svc.list(authUser.companyId, pagination);
    return { success: true, ...result };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("employees.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateEmployeeDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("employees.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateEmployeeDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("employees.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/:id/terminate", { preHandler: [app.authenticate, requirePermission("employees.terminate")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { endDate } = TerminateEmployeeDto.parse(request.body);
    const data = await svc.terminate(id, authUser.companyId, endDate);
    return reply.send({ success: true, data });
  });

  app.get("/:id/leave-balances", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getLeaveBalances(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
