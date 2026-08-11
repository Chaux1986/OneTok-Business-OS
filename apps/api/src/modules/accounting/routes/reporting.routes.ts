import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

export async function reportingRoutes(app: FastifyInstance) {
  const svc = container.services.reporting;

  app.get("/trial-balance", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = request.query as { periodId: string };
    const result = await svc.trialBalance(authUser.companyId, query.periodId);
    return { success: true, data: result };
  });

  app.get("/balance-sheet", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = request.query as { periodId: string };
    const result = await svc.balanceSheet(authUser.companyId, query.periodId);
    return { success: true, data: result };
  });

  app.get("/profit-and-loss", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = request.query as { fromDate: string; toDate: string };
    const result = await svc.profitAndLoss(authUser.companyId, query.fromDate, query.toDate);
    return { success: true, data: result };
  });

  app.get("/aged-receivables", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = request.query as { asOfDate?: string };
    const result = await svc.agedReceivables(authUser.companyId, query.asOfDate ?? "");
    return { success: true, data: result };
  });

  app.get("/aged-payables", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = request.query as { asOfDate?: string };
    const result = await svc.agedPayables(authUser.companyId, query.asOfDate ?? "");
    return { success: true, data: result };
  });

  app.get("/customer-statement", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const query = request.query as { customerId: string };
    if (!query.customerId) return reply.code(400).send({ success: false, error: "customerId is required" });
    const result = await svc.customerStatement(query.customerId, authUser.companyId);
    if (!result) return reply.code(404).send({ success: false, error: "Customer not found" });
    return { success: true, data: result };
  });

  app.get("/supplier-statement", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const query = request.query as { supplierId: string };
    if (!query.supplierId) return reply.code(400).send({ success: false, error: "supplierId is required" });
    const result = await svc.supplierStatement(query.supplierId, authUser.companyId);
    if (!result) return reply.code(404).send({ success: false, error: "Supplier not found" });
    return { success: true, data: result };
  });

  app.get("/budget-vs-actual", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const query = request.query as { budgetId: string; periodId: string };
    if (!query.budgetId || !query.periodId) return reply.code(400).send({ success: false, error: "budgetId and periodId are required" });
    const result = await svc.budgetVsActual(authUser.companyId, query.budgetId, query.periodId);
    if (!result) return reply.code(404).send({ success: false, error: "Budget not found" });
    return { success: true, data: result };
  });

  app.get("/cash-flow", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = request.query as { fromDate: string; toDate: string };
    const result = await svc.cashFlow(authUser.companyId, query.fromDate, query.toDate);
    return { success: true, data: result };
  });
}
