import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { z } from "zod";
import { ConsolidationQueryDto } from "../dto/query.dto.js";

const CreateMappingDto = z.object({
  subsidiaryCompanyId: z.string().uuid(), parentAccountId: z.string().uuid(),
  subsidiaryAccountId: z.string().uuid(), ownershipPercentage: z.string().optional(),
  isIntercompany: z.boolean().optional(),
});

export async function consolidationRoutes(app: FastifyInstance) {
  const svc = container.services.consolidation;

  app.get("/mappings", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    return { success: true, data: await svc.getMappings(authUser.companyId) };
  });

  app.post("/mappings", { preHandler: [app.authenticate, requirePermission("consolidation.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateMappingDto.parse(request.body);
    const data = await svc.createMapping({ ...body, parentCompanyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.delete("/mappings/:id", { preHandler: [app.authenticate, requirePermission("consolidation.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.deleteMapping(id, authUser.companyId);
    return reply.code(204).send();
  });

  app.get("/report", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const query = ConsolidationQueryDto.parse(request.query);
    const data = await svc.consolidate(authUser.companyId, query.periodId, query.reportingCurrency);
    return { success: true, data };
  });
}
