import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function outstandingAccountRoutes(app: FastifyInstance) {
  const svc = container.services.outstandingAccount;

  app.get("/", { preHandler: [app.authenticate, requirePermission("reconciliation.view")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { asOfDate } = request.query as { asOfDate?: string };
    const data = await svc.reconcile(authUser.companyId, asOfDate);
    return reply.send({ success: true, data });
  });
}
