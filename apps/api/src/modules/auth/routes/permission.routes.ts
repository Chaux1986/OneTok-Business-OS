import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  CreatePermissionDto,
} from "../dto/permission.dto.js";


import {
  requireUser,
} from "../guards/auth.guard.js";


import {
  requirePermission,
} from "../guards/permission.guard.js";



export async function permissionRoutes(
  app: FastifyInstance,
) {


  const permissionService =
    container.services.permission;


  app.get(
    "/",
    {
      preHandler:
        app.authenticate,
    },

    async () => {

      const permissions =
        await permissionService.list();


      return {
        success: true,
        data: permissions,
      };

    },
  );



  app.get(
    "/:id",
    {
      preHandler:
        app.authenticate,
    },

    async (
      request,
      reply,
    ) => {

      const { id } =
        request.params as {
          id: string;
        };


      const permission =
        await permissionService.getById(
          id,
        );


      return reply.send({
        success: true,
        data: permission,
      });

    },
  );



  app.post(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission("permissions.create"),
      ],
    },

    async (
      request,
      reply,
    ) => {

      const body =
        CreatePermissionDto.parse(
          request.body,
        );


      const permission =
        await permissionService.create(
          body.name,
          body.description ?? null,
        );


      return reply
        .code(201)
        .send({
          success: true,
          data: permission,
        });

    },
  );



  app.delete(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission("permissions.delete"),
      ],
    },

    async (
      request,
      reply,
    ) => {

      const { id } =
        request.params as {
          id: string;
        };


      await permissionService.delete(
        id,
      );


      return reply
        .code(204)
        .send();

    },
  );


}
