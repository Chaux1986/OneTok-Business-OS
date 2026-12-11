import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateExchangeRateDto, ConvertCurrencyQueryDto } from "../dto/tax.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function exchangeRateRoutes(app: FastifyInstance) {
  const svc = container.services.exchangeRate;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/convert", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = ConvertCurrencyQueryDto.parse(request.query);
    const data = await svc.convert(authUser.companyId, query.amount, query.from, query.to);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("exchange_rates.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateExchangeRateDto.parse(request.body);
    const data = await svc.createOrUpdate({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });
}
