import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBankTransferDto } from "../dto/bank-transfer.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function bankTransferRoutes(app: FastifyInstance) {
  const svc = container.services.bankTransfer;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("bank_transfers.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBankTransferDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("bank_transfers.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
