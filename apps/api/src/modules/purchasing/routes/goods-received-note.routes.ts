import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateGoodsReceivedNoteDto } from "../dto/goods-received-note.dto.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { PurchaseOrderFilterQueryDto } from "../../common/query.dto.js";

export async function goodsReceivedNoteRoutes(app: FastifyInstance) {
  const svc = container.services.goodsReceivedNote;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = PurchaseOrderFilterQueryDto.parse(request.query);
    const data = await svc.list(authUser.companyId, query.purchaseOrderId);
    return { success: true, data };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getById(id, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("goods_received_notes.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateGoodsReceivedNoteDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId, createdBy: authUser.id });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/:id/complete", { preHandler: [app.authenticate, requirePermission("goods_received_notes.complete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.updateStatus(id, "completed", authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("goods_received_notes.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.send({ success: true });
  });
}
