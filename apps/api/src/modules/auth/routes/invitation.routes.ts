import type {
  FastifyInstance,
} from "fastify";


import {
  container,
} from "../../../container/index.js";


import {
  InviteUserDto,
  AcceptInviteDto,
} from "../dto/invitation.dto.js";


import {
  requireUser,
} from "../guards/auth.guard.js";


import {
  requirePermission,
} from "../guards/permission.guard.js";



export async function invitationRoutes(
  app: FastifyInstance,
) {


  const invitationService =
    container.services.invitation;


  const audit =
    container.services.audit;

  const notifSvc =
    container.services.notification;


  app.post(
    "/invite",
    {
      preHandler: [
        app.authenticate,
        requirePermission("users.invite"),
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
        InviteUserDto.parse(
          request.body,
        );


      const result =
        await invitationService.invite(
          body.email,
          authUser.companyId,
          body.role,
        );


      await audit.log({
        companyId:
          authUser.companyId,
        userId:
          authUser.id,
        action: "invite",
        entityType: "user",
        description:
          `Invitation sent to ${body.email}`,
        ipAddress:
          request.ip,
        userAgent:
          request.headers[
            "user-agent"
          ],
      });

      await notifSvc.create({
        companyId: authUser.companyId,
        userId: authUser.id,
        type: "invitation.sent",
        title: "Invitation sent",
        message: `Invitation sent to ${body.email}`,
        link: "/users",
      });

      return reply
        .code(201)
        .send({
          success: true,
          data: result,
        });

    },
  );



  app.post(
    "/accept-invite",
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: "15 minutes",
        },
      },
    },

    async (
      request,
      reply,
    ) => {

      const body =
        AcceptInviteDto.parse(
          request.body,
        );


      const user =
        await invitationService.acceptInvite(
          body.token,
          body.password,
          body.firstName,
          body.lastName,
        );


      return reply
        .code(201)
        .send({
          success: true,
          data: user,
        });

    },
  );


}
