import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateTrainingCourseDto, EnrollEmployeeDto } from "../dto/training.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function trainingCourseRoutes(app: FastifyInstance) {
  const svc = container.services.trainingCourse;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("training.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateTrainingCourseDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("training.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateTrainingCourseDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("training.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}

export async function employeeTrainingRoutes(app: FastifyInstance) {
  const svc = container.services.employeeTraining;

  app.get("/employee/:employeeId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { employeeId } = request.params as { employeeId: string };
    const data = await svc.listByEmployee(employeeId, authUser.companyId);
    return { success: true, data };
  });

  app.post("/enroll", { preHandler: [app.authenticate, requirePermission("training.enroll")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = EnrollEmployeeDto.parse(request.body);
    const data = await svc.enroll({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("training.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = request.body as { status?: string; completionDate?: string; score?: number; certificateUrl?: string; notes?: string };
    const data = await svc.updateEnrollment(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("training.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.deleteEnrollment(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
