import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateBankAccountDto, CreateBankTransactionDto, UpdateBankAccountDto } from "../dto/bank.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function bankAccountRoutes(app: FastifyInstance) {
  const svc = container.services.bankAccount;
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

  app.get("/:id/transactions", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.listTransactions(id, authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("bank_accounts.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBankAccountDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("bank_accounts.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateBankAccountDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("bank_accounts.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/transactions", { preHandler: [app.authenticate, requirePermission("bank_transactions.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateBankTransactionDto.parse(request.body);
    const data = await svc.createTransaction({ ...body, companyId: authUser.companyId });
    const isInflow = data.type === "deposit" || data.type === "interest" || data.type === "transfer_in";
    await notifSvc.create({
      companyId: authUser.companyId,
      userId: authUser.id,
      type: isInflow ? "payment.received" : "payment.sent",
      title: isInflow ? "Payment received" : "Payment sent",
      message: `${isInflow ? "Received" : "Sent"} $${data.amount} on ${data.payee || data.reference || "bank transaction"}`,
      link: `/banking/transactions/${data.id}`,
    });
    return reply.code(201).send({ success: true, data });
  });
}
