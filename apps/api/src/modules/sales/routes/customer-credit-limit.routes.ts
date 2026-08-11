import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { UpdateCustomerCreditLimitDto } from "../dto/customer-credit-limit.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function customerCreditLimitRoutes(app: FastifyInstance) {
  const svc = container.services.customerCreditLimit;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.put("/:customerId", { preHandler: [app.authenticate, requirePermission("customers.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { customerId } = request.params as { customerId: string };
    const body = UpdateCustomerCreditLimitDto.parse(request.body);
    const data = await svc.update(customerId, body.creditLimit, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
