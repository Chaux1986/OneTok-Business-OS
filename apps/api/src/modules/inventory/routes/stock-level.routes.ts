import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { AdjustStockDto } from "../dto/inventory.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function stockLevelRoutes(app: FastifyInstance) {
  const svc = container.services.stockLevel;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.listByCompany(authUser.companyId);
    return { success: true, data };
  });

  app.get("/movements", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.listMovements(authUser.companyId);
    return { success: true, data };
  });

  app.post("/adjust", { preHandler: [app.authenticate, requirePermission("products.adjust_stock")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = AdjustStockDto.parse(request.body);
    const data = await svc.adjustStock({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });
}
