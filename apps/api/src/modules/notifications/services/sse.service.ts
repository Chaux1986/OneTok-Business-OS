import type { FastifyReply } from "fastify";

interface SSEClient {
  reply: FastifyReply;
  companyId: string;
}

export class SSEService {
  private clients = new Map<string, Set<SSEClient>>();

  addClient(userId: string, companyId: string, reply: FastifyReply) {
    if (!this.clients.has(userId)) {
      this.clients.set(userId, new Set());
    }
    const client = { reply, companyId };
    this.clients.get(userId)!.add(client);

    reply.raw.on("close", () => {
      this.clients.get(userId)?.delete(client);
      if (this.clients.get(userId)?.size === 0) {
        this.clients.delete(userId);
      }
    });
  }

  async notify(userId: string, event: string, data: unknown) {
    const clients = this.clients.get(userId);
    if (!clients) return;
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of clients) {
      try {
        client.reply.raw.write(message);
      } catch {
        // client disconnected
      }
    }
  }

  async notifyCompany(companyId: string, event: string, data: unknown) {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const [, clients] of this.clients) {
      for (const client of clients) {
        if (client.companyId === companyId) {
          try {
            client.reply.raw.write(message);
          } catch {
            // client disconnected
          }
        }
      }
    }
  }
}
