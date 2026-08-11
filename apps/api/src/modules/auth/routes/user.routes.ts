import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  UpdateUserDto,
  AssignRoleDto,
} from "../dto/user.dto.js";


import {
  requireUser,
} from "../guards/auth.guard.js";


import {
  requirePermission,
} from "../guards/permission.guard.js";

import {
  extractPagination,
} from "../../common/pagination.js";



export async function userRoutes(
  app: FastifyInstance,
) {


  const userService =
    container.services.user;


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

      const pagination =
        extractPagination(
          request.query as Record<string, unknown>,
        );

      const result =
        await userService.listByCompany(
          authUser.companyId,
          pagination,
        );


      return {
        success: true,
        ...result,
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


      const user =
        await userService.getById(
          id,
          authUser.companyId,
        );


      return reply.send({
        success: true,
        data: user,
      });

    },
  );



  app.put(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission("users.update"),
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
        UpdateUserDto.parse(
          request.body,
        );


      const user =
        await userService.update(
          id,
          body,
          authUser.companyId,
        );


      await audit.log({
        companyId:
          authUser.companyId,
        userId:
          authUser.id,
        action: "update",
        entityType: "user",
        entityId: id,
        description:
          "User profile updated",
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
        data: user,
      });

    },
  );



  app.get(
    "/:id/roles",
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


      const roles =
        await userService.getRoles(
          id,
          authUser.companyId,
        );


      return reply.send({
        success: true,
        data: roles,
      });

    },
  );



  app.post(
    "/:id/roles",
    {
      preHandler: [
        app.authenticate,
        requirePermission("users.assign_role"),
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
        AssignRoleDto.parse(
          request.body,
        );


      const result =
        await userService.assignRole(
          id,
          body.roleId,
          authUser.companyId,
        );


      await audit.log({
        companyId:
          authUser.companyId,
        userId:
          authUser.id,
        action: "assign_role",
        entityType: "user_role",
        entityId: id,
        description:
          `Role ${body.roleId} assigned to user`,
        ipAddress:
          request.ip,
        userAgent:
          request.headers[
            "user-agent"
          ],
      });


      return reply
        .code(201)
        .send({
          success: true,
          data: result,
        });

    },
  );



  app.delete(
    "/:id/roles/:roleId",
    {
      preHandler: [
        app.authenticate,
        requirePermission("users.remove_role"),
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
        roleId,
      } =
        request.params as {
          id: string;
          roleId: string;
        };


      await userService.removeRole(
        id,
        roleId,
        authUser.companyId,
      );


      await audit.log({
        companyId:
          authUser.companyId,
        userId:
          authUser.id,
        action: "remove_role",
        entityType: "user_role",
        entityId: id,
        description:
          `Role ${roleId} removed from user`,
        ipAddress:
          request.ip,
        userAgent:
          request.headers[
            "user-agent"
          ],
      });


      return reply
        .code(204)
        .send();

    },
  );


}
