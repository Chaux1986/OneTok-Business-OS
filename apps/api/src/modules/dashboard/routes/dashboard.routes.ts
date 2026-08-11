import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function dashboardRoutes(app: FastifyInstance) {
  const svc = container.services.dashboard;

  const endpoints = [
    { path: "/executive", method: "executive" as const, permission: "reports.create" },
    { path: "/financial", method: "financial" as const, permission: "reports.create" },
    { path: "/sales", method: "sales" as const, permission: "reports.create" },
    { path: "/expense", method: "expense" as const, permission: "reports.create" },
    { path: "/cash-flow", method: "cashFlow" as const, permission: "reports.create" },
    { path: "/compliance", method: "compliance" as const, permission: "security_policies.create" },
    { path: "/kpi", method: "kpi" as const, permission: "reports.create" },
    { path: "/health-score", method: "healthScore" as const, permission: "reports.create" },
    { path: "/insights", method: "insights" as const, permission: "insights.create" },
  ] as const;

  for (const ep of endpoints) {
    app.get(ep.path, { preHandler: [app.authenticate, requirePermission(ep.permission)] }, async (request, reply) => {
      const authUser = requireUser(request);
      const data = await svc[ep.method](authUser.companyId);
      return reply.send({ success: true, data });
    });
  }
}
