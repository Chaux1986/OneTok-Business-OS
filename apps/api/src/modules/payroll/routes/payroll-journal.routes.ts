import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreatePayrollJournalDto } from "../dto/payroll-journal.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function payrollJournalRoutes(app: FastifyInstance) {
  const svc = container.services.payrollJournal;

  app.post("/post", { preHandler: [app.authenticate, requirePermission("payroll_journal.post")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreatePayrollJournalDto.parse(request.body);
    const data = await svc.post({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.send({ success: true, data });
  });

  app.get("/:payRunId/recap", { preHandler: [app.authenticate, requirePermission("payroll_journal.view")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { payRunId } = request.params as { payRunId: string };
    const data = await svc.recap(payRunId, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
