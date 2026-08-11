import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBankStatementDto, UpdateBankStatementDto, ImportBankStatementLinesDto } from "../dto/bank-statement.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function bankStatementRoutes(app: FastifyInstance) {
  const svc = container.services.bankStatement;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("bank_statements.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBankStatementDto.parse(request.body);
    const data = await svc.upload(body, authUser.companyId, authUser.id);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("bank_statements.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateBankStatementDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("bank_statements.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.get("/:id/lines", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.listLines(id, authUser.companyId);
    return { success: true, data };
  });

  app.post("/:id/lines/import", { preHandler: [app.authenticate, requirePermission("bank_statements.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const lines = ImportBankStatementLinesDto.parse(request.body);
    const data = await svc.importCsvLines(id, lines, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
