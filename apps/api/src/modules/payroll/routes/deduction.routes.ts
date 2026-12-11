import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateDeductionDto, CreateDeductionTypeDto } from "../dto/deduction.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { EmployeeFilterQueryDto } from "../../common/query.dto.js";

export async function deductionRoutes(app: FastifyInstance) {
  const svc = container.services.deduction;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = EmployeeFilterQueryDto.parse(request.query);
    if (query.employeeId) return { success: true, data: await svc.listByEmployee(query.employeeId, authUser.companyId) };
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("deductions.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateDeductionDto.parse(request.body);
    const data = await svc.create(body, authUser.companyId);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("deductions.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateDeductionDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("deductions.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });

  app.get("/types", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.listDeductionTypes(authUser.companyId);
    return { success: true, data };
  });

  app.post("/types", { preHandler: [app.authenticate, requirePermission("deductions.manage_types")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateDeductionTypeDto.parse({ ...(request.body as object), companyId: authUser.companyId });
    const data = await svc.createDeductionType(body);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/types/:id", { preHandler: [app.authenticate, requirePermission("deductions.manage_types")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateDeductionTypeDto.partial(), request.body);
    const data = await svc.updateDeductionType(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/types/:id", { preHandler: [app.authenticate, requirePermission("deductions.manage_types")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.deleteDeductionType(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
