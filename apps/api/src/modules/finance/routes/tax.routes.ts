import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateTaxReturnDto, CreateExchangeRateDto } from "../dto/tax.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function taxReturnRoutes(app: FastifyInstance) {
  const svc = container.services.taxReturn;
  const exchangeRateSvc = container.services.exchangeRate;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("tax_returns.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateTaxReturnDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/calculate", { preHandler: [app.authenticate, requirePermission("tax_returns.calculate")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { totalSales, totalPurchases } = request.body as { totalSales: string; totalPurchases: string };
    const data = await svc.calculateFromInvoices(id, authUser.companyId, String(totalSales), String(totalPurchases));
    return reply.send({ success: true, data });
  });

  app.post("/:id/file", { preHandler: [app.authenticate, requirePermission("tax_returns.file")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.file(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/exchange-rates", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await exchangeRateSvc.list(authUser.companyId);
    return { success: true, data };
  });

  app.post("/exchange-rates", { preHandler: [app.authenticate, requirePermission("exchange_rates.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateExchangeRateDto.parse(request.body);
    const data = await exchangeRateSvc.createOrUpdate({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/convert", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { amount, fromCurrency, toCurrency } = request.body as { amount: string; fromCurrency: string; toCurrency: string };
    const data = await exchangeRateSvc.convert(authUser.companyId, String(amount), fromCurrency, toCurrency);
    return reply.send({ success: true, data });
  });
}
