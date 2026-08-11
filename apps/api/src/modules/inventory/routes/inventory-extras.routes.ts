import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateProductBatchDto, UpdateProductBatchDto, CreateSerialNumberDto, UpdateSerialNumberDto, CreateStockCountDto, CompleteStockCountDto } from "../dto/inventory.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";

export async function productBatchRoutes(app: FastifyInstance) {
  const svc = container.services.productBatch;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/by-product/:productId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { productId } = request.params as { productId: string };
    const data = await svc.listByProduct(productId, authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("products.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateProductBatchDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("products.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateProductBatchDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("products.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}

export async function serialNumberRoutes(app: FastifyInstance) {
  const svc = container.services.serialNumber;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/by-product/:productId", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { productId } = request.params as { productId: string };
    const data = await svc.listByProduct(productId, authUser.companyId);
    return { success: true, data };
  });

  app.get("/lookup/:serialNo", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { serialNo } = request.params as { serialNo: string };
    const data = await svc.lookup(serialNo, authUser.companyId);
    return { success: true, data };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("products.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateSerialNumberDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("products.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateSerialNumberDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("products.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}

export async function stockCountRoutes(app: FastifyInstance) {
  const svc = container.services.stockCount;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.list(authUser.companyId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("products.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateStockCountDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/complete", { preHandler: [app.authenticate, requirePermission("products.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CompleteStockCountDto.parse(request.body);
    const data = await svc.complete(id, { ...body, userId: authUser.id }, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("products.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
