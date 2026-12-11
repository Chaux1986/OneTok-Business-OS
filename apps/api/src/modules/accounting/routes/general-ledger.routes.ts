import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { GeneralLedgerQueryDto } from "../dto/query.dto.js";

export async function generalLedgerRoutes(app: FastifyInstance) {
  const svc = container.services.generalLedger;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = GeneralLedgerQueryDto.parse(request.query);
    const data = await svc.getLedger(authUser.companyId, query.accountId, query.fromDate, query.toDate);
    return { success: true, data };
  });
}
