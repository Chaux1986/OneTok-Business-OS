import type {
  FastifyInstance,
} from "fastify";

import {
  container,
} from "../../../container/index.js";

import {
  CreateJournalEntryDto,
  VoidJournalEntryDto,
} from "../dto/journal.dto.js";

import {
  JournalListQueryDto,
} from "../dto/query.dto.js";

import {
  requireUser,
} from "../../auth/guards/auth.guard.js";

import {
  requirePermission,
} from "../../auth/guards/permission.guard.js";

import {
  extractPagination,
} from "../../common/pagination.js";


export async function journalRoutes(
  app: FastifyInstance,
) {

  const journalService =
    container.services.journal;

  const notifSvc =
    container.services.notification;


  app.get(
    "/",
    {
      preHandler:
        app.authenticate,
    },

    async (request) => {

      const authUser =
        requireUser(request);

      const query =
        JournalListQueryDto.parse(
          request.query,
        );

      const pagination =
        extractPagination(
          request.query as Record<string, unknown>,
        );

      const result =
        await journalService.list(
          authUser.companyId,
          { ...pagination, fromDate: query.fromDate, toDate: query.toDate },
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

      const entry =
        await journalService.getById(
          id,
          authUser.companyId,
        );

      return reply.send({
        success: true,
        data: entry,
      });

    },
  );


  app.post(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "journal_entries.create",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const body =
        CreateJournalEntryDto.parse(
          request.body,
        );

      const entry =
        await journalService.create({
          ...body,
          companyId:
            authUser.companyId,
          userId: authUser.id,
        });

      await notifSvc.create({
        companyId: authUser.companyId,
        userId: authUser.id,
        type: "journal.created",
        title: "Journal entry created",
        message: `Journal entry ${entry.number || entry.id} created (${body.description || "no description"})`,
        link: `/accounting/journal/${entry.id}`,
      });

      return reply.code(201).send({
        success: true,
        data: entry,
      });

    },
  );


  app.post(
    "/:id/post",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "journal_entries.post",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const entry =
        await journalService.post(
          id,
          authUser.companyId,
        );

      await notifSvc.create({
        companyId: authUser.companyId,
        userId: authUser.id,
        type: "journal.posted",
        title: "Journal entry posted",
        message: `Journal entry ${entry.number || entry.id} has been posted`,
        link: `/accounting/journal/${entry.id}`,
      });

      return reply.send({
        success: true,
        data: entry,
      });

    },
  );


  app.post(
    "/:id/void",
    {
      preHandler: [
        app.authenticate,
        requirePermission(
          "journal_entries.void",
        ),
      ],
    },

    async (request, reply) => {

      const authUser =
        requireUser(request);

      const { id } =
        request.params as { id: string };

      const body =
        VoidJournalEntryDto.parse(
          request.body,
        );

      const entry =
        await journalService.void(
          id,
          authUser.companyId,
          authUser.id,
          body.reason,
        );

      await notifSvc.create({
        companyId: authUser.companyId,
        userId: authUser.id,
        type: "journal.voided",
        title: "Journal entry voided",
        message: `Journal entry ${entry.number || entry.id} voided: ${body.reason}`,
        link: `/accounting/journal/${entry.id}`,
      });

      return reply.send({
        success: true,
        data: entry,
      });

    },
  );


}
