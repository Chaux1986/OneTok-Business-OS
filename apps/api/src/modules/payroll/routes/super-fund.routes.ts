import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSuperFundDto, AssignEmployeeSuperFundDto } from "../dto/super-fund.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function superFundRoutes(app: FastifyInstance) {
  const svc = container.services.superFund;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("super_funds.manage")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSuperFundDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("super_funds.manage")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateSuperFundDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("super_funds.manage")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });

  app.post("/assign", { preHandler: [app.authenticate, requirePermission("super_funds.manage")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = AssignEmployeeSuperFundDto.parse(request.body);
    const data = await svc.assignEmployee(body, authUser.companyId);
    return reply.code(201).send({ success: true, data });
  });

  app.get("/employee/:employeeId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { employeeId } = request.params as { employeeId: string };
    const data = await svc.getEmployeeFunds(employeeId, authUser.companyId);
    return { success: true, data };
  });
}
