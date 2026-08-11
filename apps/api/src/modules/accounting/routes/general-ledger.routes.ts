import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

export async function generalLedgerRoutes(app: FastifyInstance) {
  const svc = container.services.generalLedger;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { accountId, fromDate, toDate } = request.query as { accountId?: string; fromDate?: string; toDate?: string };
    const data = await svc.getLedger(authUser.companyId, accountId, fromDate, toDate);
    return { success: true, data };
  });
}
