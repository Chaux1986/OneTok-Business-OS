import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

export async function financialRatiosRoutes(app: FastifyInstance) {
  const svc = container.services.financialRatios;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { periodId } = request.query as { periodId: string };
    const data = await svc.calculate(authUser.companyId, periodId);
    return { success: true, data };
  });
}
