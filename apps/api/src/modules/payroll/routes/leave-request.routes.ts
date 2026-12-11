import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateLeaveRequestDto, RejectLeaveRequestDto } from "../dto/leave-request.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { EmployeeFilterQueryDto } from "../../common/query.dto.js";


export async function leaveRequestRoutes(app: FastifyInstance) {
  const svc = container.services.leaveRequest;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = EmployeeFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.employeeId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("leave_requests.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateLeaveRequestDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/approve", { preHandler: [app.authenticate, requirePermission("leave_requests.approve")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.approve(id, authUser.companyId, "system");
    return reply.send({ success: true, data });
  });

  app.post("/:id/reject", { preHandler: [app.authenticate, requirePermission("leave_requests.reject")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { notes } = RejectLeaveRequestDto.parse(request.body);
    const data = await svc.reject(id, authUser.companyId, notes);
    return reply.send({ success: true, data });
  });
}
