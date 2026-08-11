import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { TransferStockDto } from "../dto/inventory.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function transferRoutes(app: FastifyInstance) {
  const svc = container.services.stockLevel;

  app.post("/", { preHandler: [app.authenticate, requirePermission("products.adjust_stock")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = TransferStockDto.parse(request.body);
    const data = await svc.transferStock({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });
}
