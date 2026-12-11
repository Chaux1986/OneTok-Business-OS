import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { UnauthorizedError } from "@onetok/shared";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { NotificationListQueryDto, SseTokenQueryDto } from "../../common/query.dto.js";

interface AuthPayload { id: string; companyId: string }
interface AuthServer extends FastifyInstance { authenticate: (req: FastifyRequest, reply?: FastifyReply) => Promise<void> }

const authJwt = container.services.jwt;
const sessions = container.repositories.sessions;

async function sseAuth(request: FastifyRequest) {
  const queryToken = SseTokenQueryDto.parse(request.query).token;
  if (queryToken) {
    const payload = await authJwt.verifySse(queryToken);
    const session = await sessions.findById(payload.sessionId);
    if (
      !session ||
      session.isRevoked ||
      session.expiresAt.getTime() < Date.now() ||
      session.userId !== payload.id
    ) {
      throw new UnauthorizedError("SSE session is no longer active");
    }
    (request as unknown as { authUser?: AuthPayload }).authUser = { id: payload.id, companyId: payload.companyId };
    return;
  }
  await (request.server as AuthServer).authenticate(request);
}

export async function notificationRoutes(app: FastifyInstance) {
  const svc = container.services.notification;
  const sseService = container.services.sse;

  app.post("/ticket", { preHandler: [app.authenticate] }, async (request) => {
    const authUser = requireUser(request);
    const token = await authJwt.signSseTicket({
      id: authUser.id,
      companyId: authUser.companyId,
      branchId: authUser.branchId ?? null,
      sessionId: authUser.sessionId,
    });
    return { success: true, data: { token } };
  });

  app.get("/stream", { preHandler: [sseAuth] }, async (request, reply) => {
    const authUser = requireUser(request);

    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    });

    reply.raw.write("event: connected\ndata: {}\n\n");

    sseService.addClient(authUser.id, authUser.companyId, reply);

    const keepAlive = setInterval(() => {
      try {
        reply.raw.write(":keepalive\n\n");
      } catch {
        clearInterval(keepAlive);
      }
    }, 30000);

    reply.raw.on("close", () => {
      clearInterval(keepAlive);
    });
  });

  app.get("/", { preHandler: [app.authenticate] }, async (request) => {
    const authUser = requireUser(request);
    const query = NotificationListQueryDto.parse(request.query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const result = await svc.list(authUser.id, page, limit);
    return { success: true, data: result.data, unreadCount: result.unreadCount };
  });

  app.patch("/:id/read", { preHandler: [app.authenticate] }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    const notification = await svc.markAsRead(id, authUser.id);
    return { success: true, data: notification };
  });

  app.post("/read-all", { preHandler: [app.authenticate] }, async (request) => {
    const authUser = requireUser(request);
    await svc.markAllAsRead(authUser.id);
    return { success: true };
  });

  app.delete("/:id", { preHandler: [app.authenticate] }, async (request) => {
    const authUser = requireUser(request);
    const { id } = request.params as { id: string };
    await svc.delete(id, authUser.id);
    return { success: true };
  });
}
