import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreatePettyCashFundDto, CreatePettyCashTransactionDto, UpdatePettyCashFundDto } from "../dto/petty-cash.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function pettyCashRoutes(app: FastifyInstance) {
  const svc = container.services.pettyCash;

  app.get("/funds", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.listFunds(authUser.companyId);
    return { success: true, data };
  });

  app.get("/funds/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getFund(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/funds", { preHandler: [app.authenticate, requirePermission("petty_cash.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePettyCashFundDto.parse(request.body);
    const data = await svc.createFund({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/funds/:id", { preHandler: [app.authenticate, requirePermission("petty_cash.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdatePettyCashFundDto.parse(request.body);
    const data = await svc.updateFund(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/funds/:id", { preHandler: [app.authenticate, requirePermission("petty_cash.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.deleteFund(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.get("/funds/:id/transactions", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.listTransactions(id, authUser.companyId);
    return { success: true, data };
  });

  app.post("/transactions", { preHandler: [app.authenticate, requirePermission("petty_cash.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePettyCashTransactionDto.parse(request.body);
    const data = await svc.createTransaction({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });
}
