import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateWorkOrderDto, CreateBomItemDto, CompleteWorkOrderDto, UpdateBomActualCostDto } from "../dto/work-order.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function workOrderRoutes(app: FastifyInstance) {
  const svc = container.services.workOrder;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("work_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateWorkOrderDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("work_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateWorkOrderDto.partial(), request.body);
    const data = await svc.update(id, authUser.companyId, body);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("work_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.post("/:id/start", { preHandler: [app.authenticate, requirePermission("work_orders.start")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.start(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/complete", { preHandler: [app.authenticate, requirePermission("work_orders.complete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { quantityProduced } = CompleteWorkOrderDto.parse(request.body);
    const data = await svc.complete(id, authUser.companyId, quantityProduced);
    return reply.send({ success: true, data });
  });

  app.post("/:id/bom", { preHandler: [app.authenticate, requirePermission("work_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = CreateBomItemDto.parse(request.body);
    const data = await svc.addBomItem(id, { ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id/bom/:bomId", { preHandler: [app.authenticate, requirePermission("work_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id, bomId } = request.params as { id: string; bomId: string };
    const { actualCost } = UpdateBomActualCostDto.parse(request.body);
    const data = await svc.updateBomActualCost(id, bomId, actualCost, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id/bom/:bomId", { preHandler: [app.authenticate, requirePermission("work_orders.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id, bomId } = request.params as { id: string; bomId: string };
    await svc.deleteBomItem(id, bomId, authUser.companyId);
    return reply.code(204).send();
  });
}
