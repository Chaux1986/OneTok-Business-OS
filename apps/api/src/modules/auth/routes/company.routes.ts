import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  requireUser,
} from "../guards/auth.guard.js";


import {
  requirePermission,
} from "../guards/permission.guard.js";



export async function companyRoutes(
  app: FastifyInstance,
) {


  const companyService =
    container.services.company;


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


      const company =
        await companyService.getById(
          authUser.companyId,
        );


      return {
        success: true,
        data: company,
      };

    },
  );



  app.put(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission("company.update"),
      ],
    },

    async (
      request,
      reply,
    ) => {

      const authUser =
        requireUser(
          request,
        );


      const body =
        request.body as {
          name?: string;
          legalName?: string;
          registrationNumber?: string;
          taxNumber?: string;
          email?: string;
          phone?: string;
          address?: string;
          country?: string;
        };


      const company =
        await companyService.update(
          authUser.companyId,
          body,
        );


      await audit.log({
        companyId:
          authUser.companyId,
        userId:
          authUser.id,
        action: "update",
        entityType: "company",
        entityId:
          authUser.companyId,
        description:
          "Company profile updated",
        metadata: body,
        ipAddress:
          request.ip,
        userAgent:
          request.headers[
            "user-agent"
          ],
      });


      return reply.send({
        success: true,
        data: company,
      });

    },
  );


}
