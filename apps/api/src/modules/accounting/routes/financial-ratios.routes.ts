import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { OptionalPeriodQueryDto } from "../dto/query.dto.js";

export async function financialRatiosRoutes(app: FastifyInstance) {
  const svc = container.services.financialRatios;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = OptionalPeriodQueryDto.parse(request.query);
    const data = await svc.calculate(authUser.companyId, query.periodId);
    return { success: true, data };
  });
}
