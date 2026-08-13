import type {
  FastifyInstance,
  FastifyReply,
} from "fastify";


import {
  BadRequestError,
} from "@onetok/shared";


import {
  container,
} from "../../../container/index.js";


import {
  env,
} from "../../../config/env.js";


import {
  RegisterDto,
} from "../dto/register.dto.js";


import {
  LoginDto,
} from "../dto/login.dto.js";


import {
  ChangePasswordDto,
} from "../dto/change-password.dto.js";

import {
  RequestPasswordResetDto,
  ResetPasswordDto,
} from "../dto/password-reset.dto.js";


import {
  Enable2faDto,
  Disable2faDto,
  Verify2faDto,
  Setup2faDto,
} from "../dto/two-factor.dto.js";


import {
  requireUser,
} from "../guards/auth.guard.js";



const REFRESH_COOKIE = "otk_refresh";

const REFRESH_COOKIE_PATH = "/api/auth";

const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60;


function setRefreshCookie(
  reply: FastifyReply,
  refreshToken: string,
) {

  reply.setCookie(
    REFRESH_COOKIE,
    refreshToken,
    {
      httpOnly: true,
      sameSite: "lax",
      secure:
        env.NODE_ENV === "production",
      path: REFRESH_COOKIE_PATH,
      maxAge: REFRESH_TOKEN_MAX_AGE,
    },
  );

}


function clearRefreshCookie(
  reply: FastifyReply,
) {

  reply.clearCookie(
    REFRESH_COOKIE,
    {
      path: REFRESH_COOKIE_PATH,
    },
  );

}



export async function authRoutes(
  app: FastifyInstance,
) {


  const authService =
    container.services.auth;



  app.get(
    "/test",
    async () => {

      return {
        module: "auth",
        status: "ok",
      };

    },
  );



  app.post(
    "/register",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "15 minutes",
        },
      },
    },

    async (
      request,
      reply,
    ) => {


      const body =
        RegisterDto.parse(
          request.body,
        );


      const result =
        await authService.register(
          body,
          request.headers[
            "user-agent"
          ],
          request.ip,
        );


      setRefreshCookie(
        reply,
        result.refreshToken,
      );


      return reply
        .code(201)
        .send({
          success: true,
          data: {
            user: result.user,
            token: result.token,
          },
        });

    },
  );



  app.post(
    "/login",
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
        LoginDto.parse(
          request.body,
        );


      const result =
        await authService.login(
          body,
          request.headers[
            "user-agent"
          ],
          request.ip,
        );

       
      const r = result as any;
      if (r.requiresTwoFactor) {
        return reply.send({
          success: true,
          data: {
            requiresTwoFactor: true,
            tempToken: r.tempToken,
            userId: r.user.id,
          },
        });
      }


      setRefreshCookie(
        reply,
        r.refreshToken,
      );


      return reply.send({
        success: true,
        data: {
          user: r.user,
          token: r.token,
        },
      });

    },
  );



  app.get(
    "/me",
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


      const user =
        await authService.me(
          authUser.id,
        );


      return {
        success: true,
        data: {
          user,
        },
      };


    },
  );



  app.post(
    "/logout",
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


      await authService.logout(
        authUser.id,
        authUser.sessionId,
      );


      clearRefreshCookie(
        reply,
      );


      return reply.send({
        success: true,
      });

    },
  );



  app.post(
    "/change-password",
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


      const body =
        ChangePasswordDto.parse(
          request.body,
        );


      const result =
        await authService.changePassword(
          authUser.id,
          authUser.companyId,
          body.currentPassword,
          body.newPassword,
          request.ip,
          request.headers[
            "user-agent"
          ],
        );


      return reply.send(result);

    },
  );



  app.post(
    "/forgot-password",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "15 minutes",
        },
      },
    },

    async (
      request,
      reply,
    ) => {

      const body =
        RequestPasswordResetDto.parse(
          request.body,
        );

      // Always report success so responses cannot be used to enumerate
      // registered email addresses.
      await authService.requestPasswordReset(
        body.email,
        request.headers[
          "user-agent"
        ],
        request.ip,
      );

      return reply.send({
        success: true,
        data: {
          message: "If that email is registered, a reset link has been sent",
        },
      });

    },
  );



  app.post(
    "/reset-password",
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
        ResetPasswordDto.parse(
          request.body,
        );

      const result =
        await authService.resetPassword(
          body.token,
          body.password,
          request.headers[
            "user-agent"
          ],
          request.ip,
        );

      return reply.send(result);

    },
  );



  app.post(
    "/refresh",
    {
      config: {
        rateLimit: {
          max: 20,
          timeWindow: "15 minutes",
        },
      },
    },

    async (
      request,
      reply,
    ) => {

      const refreshToken =
        request.cookies?.[REFRESH_COOKIE];

      if (!refreshToken) {

        throw new BadRequestError(
          "Refresh token required",
        );

      }


      const result =
        await authService.refreshToken(
          refreshToken,
          request.headers[
            "user-agent"
          ],
          request.ip,
        );


      setRefreshCookie(
        reply,
        result.refreshToken,
      );


      return reply.send({
        success: true,
        data: {
          token: result.token,
        },
      });

    },
  );



  // 2FA: Generate setup secret
  app.post(
    "/2fa/setup",
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: "15 minutes",
        },
      },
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

      const body =
        Setup2faDto.parse(
          request.body,
        );

      const twoFactorService =
        container.services.twoFactor;

      const userRepo =
        container.repositories.users;

      const user =
        await userRepo.findById(
          authUser.id,
        );

      const result =
        await twoFactorService.setup(
          authUser.id,
          user!.email,
          body.password,
        );

      return reply.send({
        success: true,
        data: result,
      });

    },
  );



  // 2FA: Enable with verification code
  app.post(
    "/2fa/enable",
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

      const body =
        Enable2faDto.parse(
          request.body,
        );

      const twoFactorService =
        container.services.twoFactor;

      const result =
        await twoFactorService.enable(
          authUser.id,
          body.token,
        );

      return reply.send({
        success: true,
        data: result,
      });

    },
  );



  // 2FA: Disable
  app.post(
    "/2fa/disable",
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

      const body =
        Disable2faDto.parse(
          request.body,
        );

      const twoFactorService =
        container.services.twoFactor;

      const result =
        await twoFactorService.disable(
          authUser.id,
          body.password,
        );

      return reply.send({
        success: true,
        data: result,
      });

    },
  );



  // 2FA: Verify during login (after temp token)
  app.post(
    "/2fa/verify",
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
        Verify2faDto.parse(
          request.body,
        );

      const twoFactorService =
        container.services.twoFactor;

      const authService =
        container.services.auth;

      const result =
        await authService.completeTwoFactorLogin(
          body.tempToken,
          body.token,
          request.headers[
            "user-agent"
          ],
          request.ip,
        );


      setRefreshCookie(
        reply,
        result.refreshToken,
      );


      return reply.send({
        success: true,
        data: {
          user: result.user,
          token: result.token,
        },
      });

    },
  );


}
