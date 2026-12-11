import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateProjectDto, CreateProjectTaskDto, CreateProjectExpenseDto, UpdateProjectDto, UpdateProjectTaskDto } from "../dto/project.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function projectRoutes(app: FastifyInstance) {
  const svc = container.services.project;
  const notifSvc = container.services.notification;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("projects.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateProjectDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("projects.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateProjectDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("projects.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/:id/tasks", { preHandler: [app.authenticate, requirePermission("projects.add_task")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CreateProjectTaskDto.parse(request.body);
    const data = await svc.addTask(id, body, authUser.companyId);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/tasks/:taskId", { preHandler: [app.authenticate, requirePermission("projects.update_task")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { taskId } = request.params as { taskId: string };
    const body = UpdateProjectTaskDto.parse(request.body);
    const data = await svc.updateTask(taskId, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/expenses", { preHandler: [app.authenticate, requirePermission("projects.add_expense")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CreateProjectExpenseDto.parse(request.body);
    const data = await svc.addExpense(id, { ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.delete("/:id/expenses/:expenseId", { preHandler: [app.authenticate, requirePermission("projects.add_expense")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id, expenseId } = request.params as { id: string; expenseId: string };
    await svc.deleteExpense(id, expenseId, authUser.companyId);
    return reply.code(204).send();
  });
}
