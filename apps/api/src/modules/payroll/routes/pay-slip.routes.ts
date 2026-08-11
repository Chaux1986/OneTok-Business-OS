import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";


export async function paySlipRoutes(app: FastifyInstance) {
  const paySlipRepo = container.repositories.paySlips;
  const employeeRepo = container.repositories.employees;
  const payRunRepo = container.repositories.payRuns;

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const slip = await paySlipRepo.findById(id);
    if (!slip || slip.companyId !== authUser.companyId) {
      return reply.code(404).send({ success: false, error: "Pay slip not found" });
    }
    const emp = await employeeRepo.findById(slip.employeeId);
    const lines = await paySlipRepo.findLinesByPaySlipId(id);
    const payRun = await payRunRepo.findById(slip.payRunId);
    return reply.send({
      success: true,
      data: {
        ...slip,
        employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
        employeeNumber: emp?.employeeNumber ?? "",
        employeeDepartment: emp?.department ?? null,
        payRunId: slip.payRunId,
        payRunNumber: payRun?.number ?? "",
        payRunName: payRun?.name ?? "",
        lines,
      },
    });
  });
}
