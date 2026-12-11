import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateAttendanceDto } from "../dto/attendance.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { DateFilterQueryDto } from "../../common/query.dto.js";

export async function attendanceRoutes(app: FastifyInstance) {
  const svc = container.services.attendance;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = DateFilterQueryDto.parse(request.query);
    if (query.date) {
      const data = await svc.getByDate(authUser.companyId, query.date);
      return { success: true, data };
    }
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/employee/:employeeId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { employeeId } = request.params as { employeeId: string };
    const data = await svc.listByEmployee(employeeId, authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("attendance.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateAttendanceDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("attendance.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateAttendanceDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("attendance.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
