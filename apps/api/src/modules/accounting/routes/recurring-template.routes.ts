import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { RecurringTemplateService } from "../services/recurring-template.service.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { CreateRecurringTemplateDto, UpdateRecurringTemplateDto } from "../dto/recurring-template.dto.js";


export async function recurringTemplateRoutes(app: FastifyInstance) {
  const svc = container.services.recurringTemplate as RecurringTemplateService;

  app.get("/", { preHandler: [app.authenticate, requirePermission("recurring_templates.view")] }, async (request) => {
    const authUser = requireUser(request);
    const templates = await svc.list(authUser.companyId);
    return { success: true, data: templates };
  });

  app.get("/:id", { preHandler: [app.authenticate, requirePermission("recurring_templates.view")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const template = await svc.getById(id, authUser.companyId);
    if (!template) return reply.code(404).send({ success: false, error: "Template not found" });
    return { success: true, data: template };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("recurring_templates.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateRecurringTemplateDto.parse(request.body);
    const template = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data: template });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("recurring_templates.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateRecurringTemplateDto.parse(request.body);
    const template = await svc.update(id, { ...body, companyId: authUser.companyId });
    if (!template) return reply.code(404).send({ success: false, error: "Template not found" });
    return { success: true, data: template };
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("recurring_templates.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const deleted = await svc.delete(id, authUser.companyId);
    if (!deleted) return reply.code(404).send({ success: false, error: "Template not found" });
    return reply.code(204).send();
  });

  app.post("/process", { preHandler: [app.authenticate, requirePermission("recurring_templates.process")] }, async (request, reply) => {
    const result = await svc.processDue(new Date().toISOString().split("T")[0]);
    return { success: true, data: result };
  });
}
