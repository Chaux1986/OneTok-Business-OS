import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  requireUser,
} from "../guards/auth.guard.js";



export async function sessionRoutes(
  app: FastifyInstance,
) {


  const sessionService =
    container.services.session;


  app.get(
    "/",
    {
      preHandler:
        app.authenticate,
    },

    async (
      request,
    ) => {

      const authUser =
        requireUser(
          request,
        );


      const sessions =
        await sessionService.listSessions(
          authUser.id,
        );


      return {
        success: true,
        data: sessions,
      };

    },
  );



  app.delete(
    "/:id",
    {
      preHandler:
        app.authenticate,
    },

    async (
      request,
      reply,
    ) => {

      const authUser =
        requireUser(
          request,
        );


      const { id } =
        request.params as {
          id: string;
        };


      await sessionService.revokeSession(
        id,
        authUser.id,
      );


      return reply
        .code(204)
        .send();

    },
  );



  app.delete(
    "/",
    {
      preHandler:
        app.authenticate,
    },

    async (
      request,
      reply,
    ) => {

      const authUser =
        requireUser(
          request,
        );


      await sessionService.revokeAllSessions(
        authUser.id,
      );


      return reply
        .code(204)
        .send();

    },
  );


}
