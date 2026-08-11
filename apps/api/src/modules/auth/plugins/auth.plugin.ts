import fp from "fastify-plugin";

import type {
  FastifyInstance,
} from "fastify";


import {
  UnauthorizedError,
} from "@onetok/shared";


import {
  container,
} from "../../../container/index.js";



export default fp(
  async function authPlugin(
    app: FastifyInstance,
  ) {


    const jwt =
      container.services.jwt;

    const sessions =
      container.repositories.sessions;



    app.decorateRequest(
      "authUser",
      undefined,
    );



    app.decorate(
      "authenticate",
      async function(
        request,
      ) {


        const authorization =
          request.headers.authorization;



        if (!authorization) {

          throw new UnauthorizedError(
            "Missing authorization header",
          );

        }



        const token =
          authorization.replace(
            /^Bearer\s+/i,
            "",
          );



        let payload;
        let session;

        try {

          // Only real access tokens (no `type` claim) are accepted here.
          // Refresh, invite and temp tokens are rejected outright.
          payload =
            await jwt.verifyAccess(
              token,
            );


          // Validate the JWT's session is still live so logout, password
          // changes and revocations take effect immediately.
          session =
            await sessions.findById(
              payload.sessionId,
            );


          if (
            !session ||
            session.isRevoked ||
            session.expiresAt.getTime() < Date.now() ||
            session.userId !== payload.id
          ) {

            throw new UnauthorizedError(
              "Session is no longer active",
            );

          }


        } catch (error) {

          if (
            error instanceof UnauthorizedError
          ) {

            throw error;

          }


          throw new UnauthorizedError(
            "Invalid or expired token",
          );

        }


        request.authUser = {
          id: payload.id,
          companyId: payload.companyId,
          branchId: payload.branchId,
          sessionId: session.id,
        };


      },
    );


  },
);
