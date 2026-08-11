import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateProductCategoryDto, CreateProductDto, UpdateProductCategoryDto, UpdateProductDto, AdjustStockDto } from "../dto/inventory.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { extractPagination } from "../../common/pagination.js";


export async function productCategoryRoutes(app: FastifyInstance) {
  const svc = container.services.productCategory;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("product_categories.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateProductCategoryDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("product_categories.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateProductCategoryDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("product_categories.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}


export async function productRoutes(app: FastifyInstance) {
  const svc = container.services.product;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("products.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateProductDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("products.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = UpdateProductDto.parse(request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/adjust-stock", { preHandler: [app.authenticate, requirePermission("products.adjust_stock")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = AdjustStockDto.parse(request.body);
    const data = await container.services.stockLevel.adjustStock({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.get("/reports/valuation", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.inventoryValuation(authUser.companyId);
    return { success: true, data };
  });

  app.get("/reports/low-stock", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await svc.lowStock(authUser.companyId);
    return { success: true, data };
  });

  app.get("/lookup/barcode", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const query = request.query as { code: string };
    if (!query.code) return reply.code(400).send({ success: false, error: "code is required" });
    const data = await svc.lookupByBarcode(query.code, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("products.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.get("/:id/stock", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getStockForProduct(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.get("/:id/movements", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getMovementsForProduct(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
