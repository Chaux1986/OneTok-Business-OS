import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateTimesheetDto } from "../dto/timesheet.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { TimesheetFilterQueryDto } from "../../common/query.dto.js";

export async function timesheetRoutes(app: FastifyInstance) {
  const svc = container.services.timesheet;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = TimesheetFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.employeeId, query.from, query.to);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("timesheets.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateTimesheetDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("timesheets.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateTimesheetDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("timesheets.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/:id/approve", { preHandler: [app.authenticate, requirePermission("timesheets.approve")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.approve(id, authUser.id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
