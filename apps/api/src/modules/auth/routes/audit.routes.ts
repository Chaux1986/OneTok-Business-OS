import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  requireUser,
} from "../guards/auth.guard.js";



export async function auditRoutes(
  app: FastifyInstance,
) {


  const audit =
    container.services.audit;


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


      const {
        page,
      } =
        request.query as {
          page?: string;
        };


      const logs =
        await audit.listByCompany(
          authUser.companyId,
          page
            ? parseInt(
                page,
                10,
              )
            : 1,
        );


      return {
        success: true,
        data: logs,
      };

    },
  );


}
