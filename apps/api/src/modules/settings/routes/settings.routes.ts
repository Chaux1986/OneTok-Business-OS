import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";

export async function settingsRoutes(app: FastifyInstance) {
  const companySvc = container.services.company;

  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const authUser = requireUser(request);
    const data = await companySvc.getById(authUser.companyId);
    return { success: true, data };
  });
}
