import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";
import { z } from "zod";

const CreateForecastDto = z.object({
  name: z.string().min(1), type: z.string().min(1), fiscalYear: z.string().regex(/^\d{4}$/),
  method: z.string().optional(), description: z.string().optional(),
  parameters: z.record(z.string(), z.any()).optional(),
  lines: z.array(z.object({ accountId: z.string().uuid(), month: z.string().regex(/^(0[1-9]|1[0-2])$/), amount: z.string() })).optional(),
});

const UpdateForecastDto = z.object({
  name: z.string().optional(), status: z.string().optional(), description: z.string().optional(),
  lines: z.array(z.object({ accountId: z.string().uuid(), month: z.string().regex(/^(0[1-9]|1[0-2])$/), amount: z.string() })).optional(),
});

const GenerateForecastDto = z.object({
  type: z.string().min(1),
  fiscalYear: z.string().regex(/^\d{4}$/),
});

export async function forecastRoutes(app: FastifyInstance) {
  const svc = container.services.forecast;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    return { success: true, data: await svc.list(authUser.companyId) };
  });

  app.get("/:id", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    return { success: true, data: await svc.getById(id, authUser.companyId) };
  });

  app.post("/", { preHandler: [app.authenticate, requirePermission("forecasts.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = CreateForecastDto.parse(request.body);
    const data = await svc.create({ ...body, companyId: authUser.companyId });
    return reply.code(201).send({ success: true, data });
  });

  app.post("/generate", { preHandler: [app.authenticate, requirePermission("forecasts.create")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { type, fiscalYear } = GenerateForecastDto.parse(request.body);
    const data = await svc.generate(authUser.companyId, type, fiscalYear);
    return reply.code(201).send({ success: true, data });
  });

  app.put("/:id", { preHandler: [app.authenticate, requirePermission("forecasts.update")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const body = UpdateForecastDto.parse(request.body);
    const { id } = request.params as { id: string };
    const data = await svc.update(id, body, authUser.companyId);
    return reply.send({ success: true, data });
  });

  app.delete("/:id", { preHandler: [app.authenticate, requirePermission("forecasts.delete")] }, async (request, reply) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.companyId);
    return reply.code(204).send();
  });
}
