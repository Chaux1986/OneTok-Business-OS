import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

interface PayRunRow { totalGross: string; totalNet: string; totalTax: string; }
interface EmployeeRow { isActive: boolean; }

export async function payrollReportRoutes(app: FastifyInstance) {
  const payRunSvc = container.services.payRun;
  const employeeSvc = container.services.employee;

  app.get("/summary", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const payRunsResult = await payRunSvc.list(authUser.companyId);
    const employeesResult = await employeeSvc.list(authUser.companyId);

    const payRuns: PayRunRow[] = Array.isArray(payRunsResult)
      ? payRunsResult as never
      : (payRunsResult as { data?: PayRunRow[] }).data ?? [];

    const empArr: EmployeeRow[] = Array.isArray(employeesResult)
      ? employeesResult as never
      : (employeesResult as { data?: EmployeeRow[] }).data ?? [];

    const employeeCount = empArr.filter((e) => e.isActive).length;
    let totalGross = 0; let totalNet = 0; let totalTax = 0;
    for (const r of payRuns) {
      totalGross += Number(r.totalGross);
      totalNet += Number(r.totalNet);
      totalTax += Number(r.totalTax);
    }

    return {
      success: true,
      data: {
        employeeCount,
        runCount: payRuns.length,
        totalGross,
        totalNet,
        totalTax,
        averageGrossPerRun: payRuns.length > 0 ? totalGross / payRuns.length : 0,
      },
    };
  });
}
