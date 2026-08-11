import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { PayrollExportQueryDto } from "../dto/payroll-export.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function payrollExportRoutes(app: FastifyInstance) {
  const svc = container.services.payrollExport;

  app.get("/export", { preHandler: [app.authenticate, requirePermission("payroll_exports.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const query = PayrollExportQueryDto.parse(request.query);
    if (query.format === "json") {
      const result = await svc.exportJson(query, authUser.companyId);
      return reply.send({ success: true, data: result.data, filename: result.filename });
    }
    const result = await svc.exportCsv(query, authUser.companyId);
    return reply.header("Content-Type", "text/csv").header("Content-Disposition", `attachment; filename="${result.filename}"`).send(result.data);
  });
}
