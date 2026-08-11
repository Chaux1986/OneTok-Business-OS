import type {
  FastifyRequest,
  FastifyReply,
} from "fastify";


import {
  ForbiddenError,
} from "@onetok/shared";


import {
  container,
} from "../../../container/index.js";


export function requirePermission(
  permissionName: string,
) {

  return async (
    request: FastifyRequest,
    reply: FastifyReply,
  ) => {


    const authUser =
      request.authUser;


    if (!authUser) {

      throw new ForbiddenError(
        "Unauthorized",
      );

    }


    const userService =
      container.services.user;


    const hasPermission =
      await userService.hasPermission(
        authUser.id,
        authUser.companyId,
        permissionName,
      );


    if (!hasPermission) {

      throw new ForbiddenError(
        `Missing permission: ${permissionName}`,
      );

    }


  };

}
