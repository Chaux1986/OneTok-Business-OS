import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSupplierEvaluationDto } from "../dto/supplier-evaluation.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { SupplierFilterQueryDto } from "../../common/query.dto.js";

export async function supplierEvaluationRoutes(app: FastifyInstance) {
  const svc = container.services.supplierEvaluation;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = SupplierFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.supplierId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("supplier_evaluations.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSupplierEvaluationDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("supplier_evaluations.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
