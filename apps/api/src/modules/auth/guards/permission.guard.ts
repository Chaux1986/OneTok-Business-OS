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

      void recordDenial(
        request,
        authUser,
        permissionName,
      );


      throw new ForbiddenError(
        `Missing permission: ${permissionName}`,
      );

    }


  };

}


async function recordDenial(
  request: FastifyRequest,
  authUser: {
    id: string;
    companyId: string;
  },
  permissionName: string,
) {

  try {

    await container.services.securityEvent.create({
      companyId: authUser.companyId,
      eventType: "permission_denied",
      severity: "warning",
      source: permissionName.slice(0, 100),
      details: `user ${authUser.id} ${request.method} ${request.url}`,
    });

  } catch (error) {

    request.log.error(
      { error, permissionName },
      "failed to record security event for permission denial",
    );

  }

}
