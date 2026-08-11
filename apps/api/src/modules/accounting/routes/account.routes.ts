import type {
  FastifyInstance,
} from "fastify";

import {
  container,
} from "../../../container/index.js";

import {
  CreateAccountDto,
  UpdateAccountDto,
} from "../dto/account.dto.js";

import {
  requireUser,
} from "../../auth/guards/auth.guard.js";

import {
  requirePermission,
} from "../../auth/guards/permission.guard.js";

import {
  extractPagination,
} from "../../common/pagination.js";


export async function accountRoutes(
  app: FastifyInstance,
) {

  const accountService =
    container.services.account;


  app.get(
    "/",
    {
      preHandler:
        app.authenticate,
    },

    async (request) => {

      const authUser =
        requireUser(request);

      const pagination =
        extractPagination(
          request.query as Record<string, unknown>,
        );

      const result =
        await accountService.list(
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

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const account =
        await accountService.getById(
          id,
          authUser.companyId,
        );

      return reply.send({
        success: true,
        data: account,
      });

    },
  );


  app.get(
    "/:id/children",
    {
      preHandler:
        app.authenticate,
    },

    async (request) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const children =
        await accountService.getChildren(
          id,
          authUser.companyId,
        );

      return {
        success: true,
        data: children,
      };

    },
  );


  app.get(
    "/type/:type",
    {
      preHandler:
        app.authenticate,
    },

    async (request) => {

      const authUser =
        requireUser(request);

      const { type } =
        request.params as { type: string };

      const accounts =
        await accountService.getByType(
          type,
          authUser.companyId,
        );

      return {
        success: true,
        data: accounts,
      };

    },
  );


  app.post(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "accounts.create",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const body =
        CreateAccountDto.parse(
          request.body,
        );

      const account =
        await accountService.create({
          ...body,
          companyId:
            authUser.companyId,
        });

      return reply.code(201).send({
        success: true,
        data: account,
      });

    },
  );


  app.put(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "accounts.update",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const body =
        UpdateAccountDto.parse(
          request.body,
        );

      const account =
        await accountService.update(
          id,
          body,
          authUser.companyId,
        );

      return reply.send({
        success: true,
        data: account,
      });

    },
  );


  app.delete(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "accounts.delete",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      await accountService.delete(
        id,
        authUser.companyId,
      );

      return reply.code(204).send();

    },
  );


}
