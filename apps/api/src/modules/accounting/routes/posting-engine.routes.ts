import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { z } from "zod";

const BatchPostDto = z.object({ ids: z.array(z.string().uuid()) });
const CreateAndPostDto = z.object({
  date: z.string(), type: z.string(), description: z.string().optional(),
  reference: z.string().optional(),
  lines: z.array(z.object({ accountId: z.string().uuid(), debit: z.string().default("0"), credit: z.string().default("0"), description: z.string().optional() })).min(2),
});

export async function postingEngineRoutes(app: FastifyInstance) {
  const svc = container.services.postingEngine;

  app.post("/:id/post", { preHandler: [app.authenticate, requirePermission("journal_entries.post")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const entry = await svc.post(id, authUser.companyId);
    return reply.send({ success: true, data: entry });
  });

  app.post("/batch-post", { preHandler: [app.authenticate, requirePermission("journal_entries.post")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = BatchPostDto.parse(request.body);
    const results = await svc.batchPost(body.ids, authUser.companyId);
    return reply.send({ success: true, data: results });
  });

  app.post("/create-and-post", { preHandler: [app.authenticate, requirePermission("journal_entries.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateAndPostDto.parse(request.body);
    const entry = await svc.createAndPost({ ...body, companyId: authUser.companyId, userId: authUser.id });
    return reply.code(201).send({ success: true, data: entry });
  });
}
