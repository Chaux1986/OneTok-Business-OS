import type {
  FastifyInstance,
} from "fastify";

import {
  container,
} from "../../../container/index.js";

import {
  CreatePeriodDto,
} from "../dto/period.dto.js";

import {
  requireUser,
} from "../../auth/guards/auth.guard.js";

import {
  requirePermission,
} from "../../auth/guards/permission.guard.js";


export async function periodRoutes(
  app: FastifyInstance,
) {

  const periodService =
    container.services.period;


  app.get(
    "/",
    {
      preHandler:
        app.authenticate,
    },

    async (request) => {

      const authUser =
        requireUser(request);

      const periods =
        await periodService.list(
          authUser.companyId,
        );

      return {
        success: true,
        data: periods,
      };

    },
  );


  app.get(
    "/:id",
    {
      preHandler:
        app.authenticate,
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const period =
        await periodService.getById(
          id,
          authUser.companyId,
        );

      return reply.send({
        success: true,
        data: period,
      });

    },
  );


  app.post(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "periods.create",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const body =
        CreatePeriodDto.parse(
          request.body,
        );

      const period =
        await periodService.create({
          ...body,
          companyId:
            authUser.companyId,
        });

      return reply.code(201).send({
        success: true,
        data: period,
      });

    },
  );


  app.post(
    "/:id/close",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "periods.close",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const period =
        await periodService.close(
          id,
          authUser.companyId,
          authUser.id,
        );

      return reply.send({
        success: true,
        data: period,
      });

    },
  );


}
