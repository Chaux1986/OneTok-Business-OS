import type {
  FastifyPluginAsync
} from "fastify";


export const healthRoute: FastifyPluginAsync =
async (app) => {

  app.get(
    "/health",
    async () => {

      return {
        status: "ok",
        service: "OneTok Business OS API",
        timestamp: new Date().toISOString(),
      };

    }
  );

};
