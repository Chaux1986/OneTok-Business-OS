import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBankTransactionDto } from "../dto/bank.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { z } from "zod";

const VoidBankTransactionBody = z.object({
  reason: z.string().optional(),
});

export async function bankTransactionRoutes(app: FastifyInstance) {
  const svc = container.services.bankAccount;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.listTransactionsByCompany(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const item = await svc.getTransaction(id, authUser.companyId);
    return reply.send({ success: true, data: item });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("bank_transactions.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBankTransactionDto.parse(request.body);
    const data = await svc.createTransaction({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/void", { preHandler: [app.authenticate, requirePermission("bank_transactions.void")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = VoidBankTransactionBody.parse(request.body ?? {});
    const data = await svc.voidTransaction(id, authUser.companyId, authUser.id, body.reason);
    return reply.send({ success: true, data });
  });
}
