import fp from "fastify-plugin";
import type { FastifyError } from "fastify";

import {
  ZodError,
} from "zod";

import {
  AppError,
} from "@onetok/shared";


export const errorHandlerPlugin =
  fp(async (app) => {

    app.setErrorHandler(
      (
        error,
        request,
        reply,
      ) => {

        if (
          error instanceof
          AppError
        ) {

          return reply
            .status(
              error.statusCode,
            )
            .send({

              success: false,

              error:
                error.message,

              code:
                error.code,

            });

        }


        if (
          error instanceof
          ZodError
        ) {

          return reply
            .status(422)
            .send({

              success: false,

              error:
                "Validation failed",

              code:
                "VALIDATION_ERROR",

              details:
                error.issues,

            });

        }


        if (
          (error as FastifyError)
            .statusCode === 429
        ) {

          return reply
            .status(429)
            .send({

              success: false,

              error:
                "Too many requests, please slow down",

              code:
                "RATE_LIMITED",

            });

        }


        request.log.error(
          error,
        );


        return reply
          .status((error as FastifyError).statusCode ?? 500)
          .send({

            success: false,

            error:
              "Internal server error",

            code:
              "INTERNAL_ERROR",

          });

      },
    );

  });
