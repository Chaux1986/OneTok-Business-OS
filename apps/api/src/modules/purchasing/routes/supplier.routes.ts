import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateSupplierDto, UpdateSupplierDto } from "../dto/supplier.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { extractPagination } from "../../common/pagination.js";


export async function supplierRoutes(app: FastifyInstance) {
  const svc = container.services.supplier;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const pagination = extractPagination(request.query as Record<string, unknown>);
    const result = await svc.list(authUser.companyId, pagination);
    return { success: true, ...result };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("suppliers.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSupplierDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("suppliers.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateSupplierDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("suppliers.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
