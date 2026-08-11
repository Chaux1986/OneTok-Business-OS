import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

export async function complianceReportRoutes(app: FastifyInstance) {
  const svc = container.services.complianceReport;

  app.get("/summary", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.getSummary(authUser.companyId);
    return { success: true, data };
  });
}
