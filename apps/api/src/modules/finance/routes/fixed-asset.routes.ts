import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { CreateFixedAssetDto, DepreciateFixedAssetDto, RunDepreciationDto } from "../dto/fixed-asset.dto.js";
import { parsePartial } from "../../common/partial-parse.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function fixedAssetRoutes(app: FastifyInstance) {
  const svc = container.services.fixedAsset;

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

  app.post("/", { preHandler: [app.authenticate, requirePermission("fixed_assets.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateFixedAssetDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("fixed_assets.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const body = parsePartial(CreateFixedAssetDto.partial(), request.body);
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.post("/:id/depreciate", { preHandler: [app.authenticate, requirePermission("fixed_assets.depreciate")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const { amount } = DepreciateFixedAssetDto.parse(request.body);
    const data = await svc.depreciate(id, authUser.companyId, amount);
    return reply.send({ success: true, data });
  });

  app.post("/run-depreciation", { preHandler: [app.authenticate, requirePermission("fixed_assets.depreciate")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { asOfDate } = RunDepreciationDto.parse(request.body ?? {});
    const date = asOfDate ?? new Date().toISOString().split("T")[0];
    const data = await svc.runDepreciation(authUser.companyId, date);
    return reply.send({ success: true, data });
  });

  app.get("/:id/schedule", { preHandler: app.authenticate }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const data = await svc.getSchedule(id, authUser.companyId);
    return reply.send({ success: true, data });
  });
}
