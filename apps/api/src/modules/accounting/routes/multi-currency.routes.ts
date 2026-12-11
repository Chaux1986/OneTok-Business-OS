import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { ConvertAmountQueryDto, ReportingCurrencyQueryDto } from "../dto/query.dto.js";

export async function multiCurrencyRoutes(app: FastifyInstance) {
  const svc = container.services.multiCurrency;

  app.get("/convert", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = ConvertAmountQueryDto.parse(request.query);
    const result = await svc.convert(authUser.companyId, Number(query.amount), query.fromCurrency, query.toCurrency);
    return { success: true, data: { amount: result, fromCurrency: query.fromCurrency, toCurrency: query.toCurrency } };
  });

  app.get("/balances", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = ReportingCurrencyQueryDto.parse(request.query);
    const data = await svc.getBalancesInReportingCurrency(authUser.companyId, query.periodId, query.reportingCurrency);
    return { success: true, data };
  });

  app.get("/fx-gain-loss", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = ReportingCurrencyQueryDto.parse(request.query);
    const data = await svc.calculateFxGainLoss(authUser.companyId, query.periodId, query.reportingCurrency);
    return { success: true, data };
  });
}
