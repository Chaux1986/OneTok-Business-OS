import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateReconciliationDto, ToggleMatchDto } from "../dto/reconciliation.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function reconciliationRoutes(app: FastifyInstance) {
  const svc = container.services.reconciliation;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("bank_accounts.reconcile")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateReconciliationDto.parse(request.body);
    const data = await svc.start({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/toggle-match", { preHandler: [app.authenticate, requirePermission("bank_accounts.reconcile")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { entryId } = ToggleMatchDto.parse(request.body);
    const data = await svc.toggleMatch(id, entryId, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/match-all", { preHandler: [app.authenticate, requirePermission("bank_accounts.reconcile")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.matchAll(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/unmatch-all", { preHandler: [app.authenticate, requirePermission("bank_accounts.reconcile")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.unmatcheAll(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/complete", { preHandler: [app.authenticate, requirePermission("bank_accounts.reconcile")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.complete(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/auto-match", { preHandler: [app.authenticate, requirePermission("bank_accounts.reconcile")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.autoMatch(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("reconciliations.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
