import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateCreditNoteDto, UpdateCreditNoteDto } from "../dto/credit-note.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { CustomerFilterQueryDto } from "../../common/query.dto.js";

export async function creditNoteRoutes(app: FastifyInstance) {
  const svc = container.services.creditNote;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = CustomerFilterQueryDto.parse(request.query);
    if (query.customerId) {
      const data = await svc.listByCustomer(query.customerId, authUser.companyId);
      return { success: true, data };
    }
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("credit_notes.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateCreditNoteDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/post", { preHandler: [app.authenticate, requirePermission("credit_notes.post")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.post(id, authUser.companyId, authUser.id);
    return reply.send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("credit_notes.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const data = await svc.void(id, authUser.companyId, authUser.id, body.reason);
    return reply.send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("credit_notes.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateCreditNoteDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("credit_notes.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
