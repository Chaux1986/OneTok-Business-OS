import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  CreateBranchDto,
  UpdateBranchDto,
} from "../dto/branch.dto.js";


import {
  requireUser,
} from "../guards/auth.guard.js";


import {
  requirePermission,
} from "../guards/permission.guard.js";



export async function branchRoutes(
  app: FastifyInstance,
) {


  const branchService =
    container.services.branch;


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


      const branches =
        await branchService.list(
          authUser.companyId,
        );


      return {
        success: true,
        data: branches,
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


      const branch =
        await branchService.getById(
          id,
          authUser.companyId,
        );


      return reply.send({
        success: true,
        data: branch,
      });

    },
  );



  app.post(
    "/",
    {
      preHandler: [
        app.authenticate,
        requirePermission("branches.create"),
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
        CreateBranchDto.parse(
          request.body,
        );


      const branch =
        await branchService.create({
          ...body,
          companyId:
            authUser.companyId,
        });


      return reply
        .code(201)
        .send({
          success: true,
          data: branch,
        });

    },
  );



  app.put(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission("branches.update"),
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
        UpdateBranchDto.parse(
          request.body,
        );


      const branch =
        await branchService.update(
          id,
          body,
          authUser.companyId,
        );


      return reply.send({
        success: true,
        data: branch,
      });

    },
  );



  app.delete(
    "/:id",
    {
      preHandler: [
        app.authenticate,
        requirePermission("branches.delete"),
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


      await branchService.delete(
        id,
        authUser.companyId,
      );


      return reply
        .code(204)
        .send();

    },
  );


}
