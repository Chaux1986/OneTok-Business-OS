import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignPermissionDto,
} from "../dto/role.dto.js";


import {
  requireUser,
} from "../guards/auth.guard.js";


import {
  requirePermission,
} from "../guards/permission.guard.js";



export async function roleRoutes(
  app: FastifyInstance,
) {


  const roleService =
    container.services.role;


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


      const roles =
        await roleService.list(
          authUser.companyId,
        );


      return {
        success: true,
        data: roles,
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

      const authUser =
        requireUser(
          request,
        );


      const { id } =
        request.params as {
          id: string;
        };


      const role =
        await roleService.getById(
          id,
          authUser.companyId,
        );


      return reply.send({
        success: true,
        data: role,
      });

    },
  );



  app.post(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission("roles.create"),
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
        CreateRoleDto.parse(
          request.body,
        );


      const role =
        await roleService.create(
          body.name,
          body.description ?? null,
          authUser.companyId,
        );


      return reply
        .code(201)
        .send({
          success: true,
          data: role,
        });

    },
  );



  app.put(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission("roles.update"),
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


      const { id } =
        request.params as {
          id: string;
        };


      const body =
        UpdateRoleDto.parse(
          request.body,
        );


      const role =
        await roleService.update(
          id,
          body,
          authUser.companyId,
        );


      return reply.send({
        success: true,
        data: role,
      });

    },
  );



  app.delete(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission("roles.delete"),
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


      const { id } =
        request.params as {
          id: string;
        };


      await roleService.delete(
        id,
        authUser.companyId,
      );


      return reply
        .code(204)
        .send();

    },
  );



  app.post(
    "/:id/permissions",
    {
      preHandler: [
        app.authenticate,
        requirePermission("roles.assign_permission"),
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


      const { id } =
        request.params as {
          id: string;
        };


      const body =
        AssignPermissionDto.parse(
          request.body,
        );


      const result =
        await roleService.assignPermission(
          id,
          body.permissionId,
          authUser.companyId,
        );


      return reply
        .code(201)
        .send({
          success: true,
          data: result,
        });

    },
  );



  app.delete(
    "/:id/permissions/:permissionId",
    {
      preHandler: [
        app.authenticate,
        requirePermission("roles.remove_permission"),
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


      const {
        id,
        permissionId,
      } =
        request.params as {
          id: string;
          permissionId: string;
        };


      await roleService.removePermission(
        id,
        permissionId,
        authUser.companyId,
      );


      return reply
        .code(204)
        .send();

    },
  );


}
