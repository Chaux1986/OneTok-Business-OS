import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

export async function multiCurrencyRoutes(app: FastifyInstance) {
  const svc = container.services.multiCurrency;

  app.get("/convert", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { amount, fromCurrency, toCurrency } = request.query as { amount: string; fromCurrency: string; toCurrency: string };
    const result = await svc.convert(authUser.companyId, Number(amount), fromCurrency, toCurrency);
    return { success: true, data: { amount: result, fromCurrency, toCurrency } };
  });

  app.get("/balances", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { periodId, reportingCurrency } = request.query as { periodId: string; reportingCurrency: string };
    const data = await svc.getBalancesInReportingCurrency(authUser.companyId, periodId, reportingCurrency);
    return { success: true, data };
  });

  app.get("/fx-gain-loss", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { periodId, reportingCurrency } = request.query as { periodId: string; reportingCurrency: string };
    const data = await svc.calculateFxGainLoss(authUser.companyId, periodId, reportingCurrency);
    return { success: true, data };
  });
}
