import type {
  FastifyRequest,
} from "fastify";


import {
  UnauthorizedError,
} from "@onetok/shared";


export function requireUser(
  request: FastifyRequest,
) {


  if (!request.authUser) {

    throw new UnauthorizedError(
      "Unauthorized",
    );

  }


  return request.authUser;

}
