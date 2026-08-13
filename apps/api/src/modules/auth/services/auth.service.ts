import { randomUUID } from "node:crypto";

import {
  db,
  companies,
  users,
  branches,
  roles,
  permissions,
  rolePermissions,
  userRoles,
} from "@onetok/db";

import {
  eq,
  and,
  isNull,
} from "drizzle-orm";

import type {
  RegisterDtoType,
} from "../dto/register.dto.js";

import type {
  LoginDtoType,
} from "../dto/login.dto.js";


import {
  UserRepository,
} from "../repositories/user.repository.js";


import {
  PasswordService,
} from "./password.service.js";


import {
  JwtService,
} from "./jwt.service.js";


import {
  sanitizeUser,
} from "../utils/sanitize-user.js";


import {
  UnauthorizedError,
  BadRequestError,
  NotFoundError,
} from "@onetok/shared";

import type {
  SessionService,
} from "./session.service.js";

import type {
  AuditService,
} from "./audit.service.js";

import type {
  UserService,
} from "./user.service.js";

import type {
  TwoFactorService,
} from "./two-factor.service.js";

import type {
  OutboundEmailService,
} from "../../notifications/services/outbound-email.service.js";

import {
  env,
} from "../../../config/env.js";


import {
  getOrCreateDefaultBranch,
  getOrCreateRole,
  assignRoleToUser,
  memberPermissionNames,
} from "./access-bootstrap.js";



export class AuthService {


  constructor(

    private readonly userRepo:
      UserRepository,

    private readonly password:
      PasswordService,

    private readonly jwt:
      JwtService,

    private readonly sessionService:
      SessionService,

    private readonly audit:
      AuditService,

    private readonly userService:
      UserService,

    private readonly twoFactor:
      TwoFactorService,

    private readonly email:
      OutboundEmailService,

  ) {}





  async register(
    data: RegisterDtoType,
    userAgent?: string,
    ipAddress?: string,
  ) {


    const passwordHash =
      await this.password.hash(
        data.password,
      );



    const result =
      await db.transaction(
        async (tx) => {

          const [company] =
            await tx
              .insert(companies)
              .values({
                name:
                  data.companyName,
                email:
                  data.email,
              })
              .returning();


          const [branch] =
            await tx
              .insert(branches)
              .values({
                companyId:
                  company.id,
                name:
                  "Head Office",
                code:
                  "HQ",
                isHeadOffice:
                  true,
                isActive:
                  true,
              })
              .returning();


          const [user] =
            await tx
              .insert(users)
              .values({

                email:
                  data.email,

                passwordHash,

                firstName:
                  data.firstName,

                lastName:
                  data.lastName ??
                  null,

                companyId:
                  company.id,

                branchId:
                  branch.id,

              })
              .returning();


          const [adminRole] =
            await tx
              .insert(roles)
              .values({
                companyId:
                  company.id,
                name:
                  "Admin",
                description:
                  "Full system access",
              })
              .returning();


          const allPermissions =
            await tx
              .select()
              .from(permissions);


          if (allPermissions.length > 0) {

            await tx
              .insert(rolePermissions)
              .values(
                allPermissions.map(
                  (p) => ({
                    roleId:
                      adminRole.id,
                    permissionId:
                      p.id,
                  }),
                ),
              );

          }


          await tx
            .insert(userRoles)
            .values({
              userId:
                user.id,
              roleId:
                adminRole.id,
            });


          return {
            company,
            branch,
            user,
          };

        },
      );



    const sessionId =
      randomUUID();


    const refreshToken =
      await this.jwt.signRefresh({

        id:
          result.user.id,

        companyId:
          result.user.companyId,

        branchId:
          result.user.branchId,

        sessionId,

      });


    const refreshTokenHash =
      await this.password.hash(
        refreshToken,
      );


    const session =
      await this.sessionService.createSession(
        result.user.id,
        refreshTokenHash,
        userAgent,
        ipAddress,
        sessionId,
      );


    const token =
      await this.jwt.sign({

        id:
          result.user.id,

        companyId:
          result.user.companyId,

        branchId:
          result.user.branchId,

        sessionId:
          session.id,

      });


    await this.sessionService.recordLoginAttempt(
      data.email,
      true,
      undefined,
      result.company.id,
      result.user.id,
      ipAddress,
      userAgent,
    );


    await this.audit.log({
      companyId: result.company.id,
      userId: result.user.id,
      action: "register",
      entityType: "user",
      entityId: result.user.id,
      description: "New user registered",
      ipAddress,
      userAgent,
    });



    return {

      user:
        sanitizeUser(
          result.user,
        ),

      company:
        result.company,

      token,

      refreshToken,

    };

  }




  async login(
    data: LoginDtoType,
    userAgent?: string,
    ipAddress?: string,
  ) {


    const candidates =
      data.companyId
        ? await this.userRepo
          .findByCompanyIdAndEmail(
            data.companyId,
            data.email,
          )
          .then(
            (user) =>
              user
                ? [user]
                : [],
          )
        : await this.userRepo
          .findAllByEmail(
            data.email,
          );


    if (candidates.length === 0) {

      await this.sessionService.recordLoginAttempt(
        data.email,
        false,
        "User not found",
        undefined,
        undefined,
        ipAddress,
        userAgent,
      );

      throw new UnauthorizedError(
        "Invalid credentials",
      );

    }


    if (!data.companyId && candidates.length > 1) {

      await this.sessionService.recordLoginAttempt(
        data.email,
        false,
        "Ambiguous account",
        undefined,
        undefined,
        ipAddress,
        userAgent,
      );

      throw new BadRequestError(
        "Multiple accounts use this email; contact support for assistance",
      );

    }


    const user = candidates[0];


    if (!user.isActive) {

      await this.sessionService.recordLoginAttempt(
        data.email,
        false,
        "Account deactivated",
        user.companyId,
        user.id,
        ipAddress,
        userAgent,
      );

      throw new UnauthorizedError(
        "Account is deactivated",
      );

    }


    await this.sessionService.checkLoginAllowed(
      data.email,
    );



    const valid =
      await this.password.verify(

        data.password,

        user.passwordHash,

      );



    if (!valid) {

      await this.sessionService.recordLoginAttempt(
        data.email,
        false,
        "Invalid password",
        user.companyId,
        user.id,
        ipAddress,
        userAgent,
      );

      throw new UnauthorizedError(
        "Invalid credentials",
      );

    }



    // If 2FA is enabled, return a temp token instead of full auth
    if (user.twoFactorEnabled) {

      await this.sessionService.recordLoginAttempt(
        data.email,
        true,
        "2FA required",
        user.companyId,
        user.id,
        ipAddress,
        userAgent,
      );

      const tempToken =
        await this.jwt.signTemp({
          id: user.id,
          companyId: user.companyId,
        });

      return {
        requiresTwoFactor: true as const,
        tempToken,
        user: sanitizeUser(user),
      };
    }


    return this.completeLogin(user, userAgent, ipAddress);

  }


  async completeTwoFactorLogin(
    tempToken: string,
    twoFactorCode: string,
    userAgent?: string,
    ipAddress?: string,
  ) {

    let payload: { id: string; companyId: string };
    try {
      payload = await this.jwt.verifyTemp(tempToken);
    } catch {
      throw new UnauthorizedError("Invalid or expired temp token");
    }

    await this.twoFactor.verifyLogin(payload.id, twoFactorCode);

    const user = await this.userRepo.findById(payload.id);
    if (!user || !user.isActive) {
      throw new UnauthorizedError("User not found or deactivated");
    }

    return this.completeLogin(user, userAgent, ipAddress);
  }


  private async ensureUserAccess(
    userId: string,
    companyId: string,
  ) {

    const [existingRole] =
      await db
        .select()
        .from(userRoles)
        .where(
          eq(
            userRoles.userId,
            userId,
          ),
        )
        .limit(1);

    if (existingRole) {
      return;
    }

    await db.transaction(
      async (tx) => {

        const branch =
          await getOrCreateDefaultBranch(
            tx,
            companyId,
          );

        const allPermissionNames =
          await tx
            .select()
            .from(permissions);

        const memberRole =
          await getOrCreateRole(
            tx,
            companyId,
            "Member",
            "Operational access",
            memberPermissionNames(
              allPermissionNames.map(
                (p) =>
                  p.name,
              ),
            ),
          );

        await assignRoleToUser(
          tx,
          userId,
          memberRole.id,
        );

        await tx
          .update(users)
          .set({
            branchId:
              branch.id,
          })
          .where(
            and(
              eq(
                users.id,
                userId,
              ),
              isNull(
                users.branchId,
              ),
            ),
          );

      },
    );

  }


  private async completeLogin(
    user: NonNullable<Awaited<ReturnType<UserRepository["findByEmail"]>>>,
    userAgent?: string,
    ipAddress?: string,
  ) {

    await this.ensureUserAccess(
      user.id,
      user.companyId,
    );

    if (!user.branchId) {

      const fresh =
        await this.userRepo.findById(
          user.id,
        );

      if (fresh?.branchId) {
        user.branchId =
          fresh.branchId;
      }

    }

    const sessionId =
      randomUUID();


    const refreshToken =
      await this.jwt.signRefresh({

        id:
          user.id,

        companyId:
          user.companyId,

        branchId:
          user.branchId,

        sessionId,

      });


    const refreshTokenHash =
      await this.password.hash(
        refreshToken,
      );


    const session =
      await this.sessionService.createSession(
        user.id,
        refreshTokenHash,
        userAgent,
        ipAddress,
        sessionId,
      );


    const token =
      await this.jwt.sign({

        id:
          user.id,

        companyId:
          user.companyId,

        branchId:
          user.branchId,

        sessionId:
          session.id,

      });


    await this.sessionService.recordLoginAttempt(
      user.email,
      true,
      undefined,
      user.companyId,
      user.id,
      ipAddress,
      userAgent,
    );


    await this.audit.log({
      companyId: user.companyId,
      userId: user.id,
      action: "login",
      entityType: "session",
      description: "User logged in",
      ipAddress,
      userAgent,
    });



    return {

      user:
        sanitizeUser(
          user,
        ),

      token,

      refreshToken,

    };

  }




  async me(
    id: string,
  ) {


    const user =
      await this.userRepo.findById(
        id,
      );



    if (!user) {

      throw new UnauthorizedError(
        "User not found",
      );

    }



    return sanitizeUser(
      user,
    );

  }




  async logout(
    userId: string,
    sessionId?: string,
  ) {

    if (sessionId) {

      await this.sessionService.revokeSession(
        sessionId,
        userId,
      );

      return;

    }


    await this.sessionService.revokeAllSessions(
      userId,
    );

  }



  async refreshToken(
    refreshToken: string,
    userAgent?: string,
    ipAddress?: string,
  ) {

    let payload;

    try {

      payload =
        await this.jwt.verifyRefresh(
          refreshToken,
        );

    } catch {

      throw new UnauthorizedError(
        "Invalid refresh token",
      );

    }


    const user =
      await this.userRepo.findById(
        payload.id,
      );


    if (
      !user ||
      !user.isActive
    ) {

      throw new UnauthorizedError(
        "Invalid refresh token",
      );

    }


    // The refresh token must match the persisted session (not revoked,
    // not expired, token hash matches). Reuse of a rotated token revokes
    // the session outright.
    await this.sessionService.validateRefresh(
      payload.sessionId,
      user.id,
      refreshToken,
    );


    const sessionId =
      randomUUID();


    const newRefreshToken =
      await this.jwt.signRefresh({
        id: user.id,
        companyId: user.companyId,
        branchId: user.branchId,
        sessionId,
      });


    const newRefreshTokenHash =
      await this.password.hash(
        newRefreshToken,
      );


    // Rotate the session: revoke the old one, persist the new one using the
    // same session id both tokens will reference.
    const session =
      await this.sessionService.rotateSession(
        payload.sessionId,
        user.id,
        newRefreshTokenHash,
        userAgent,
        ipAddress,
        sessionId,
      );


    const newToken =
      await this.jwt.sign({
        id: user.id,
        companyId: user.companyId,
        branchId: user.branchId,
        sessionId: session.id,
      });


    return {
      token: newToken,
      refreshToken: newRefreshToken,
    };

  }



  async changePassword(
    userId: string,
    companyId: string,
    currentPassword: string,
    newPassword: string,
    ipAddress?: string,
    userAgent?: string,
  ) {

    const user =
      await this.userRepo.findById(
        userId,
      );


    if (!user) {

      throw new NotFoundError(
        "User not found",
      );

    }


    const isValid =
      await this.password.verify(
        currentPassword,
        user.passwordHash,
      );


    if (!isValid) {

      throw new UnauthorizedError(
        "Current password is incorrect",
      );

    }


    const samePassword =
      await this.password.verify(
        newPassword,
        user.passwordHash,
      );


    if (samePassword) {

      throw new BadRequestError(
        "New password must be different from the current password",
      );

    }


    const newHash =
      await this.password.hash(
        newPassword,
      );


    await this.userRepo.update(
      userId,
      {
        passwordHash: newHash,
      },
    );


    // Invalidate every session so all devices must re-authenticate.
    await this.sessionService.revokeAllSessions(
      userId,
    );


    await this.audit.log({
      companyId,
      userId,
      action: "PASSWORD_CHANGED",
      entityType: "user",
      entityId: userId,
      description: "User changed their password",
      ipAddress,
      userAgent,
    });


    return {
      success: true,
    };

  }


  async requestPasswordReset(
    email: string,
    userAgent?: string,
    ipAddress?: string,
  ) {

    const users =
      await this.userRepo.findAllByEmail(
        email,
      );

    for (const user of users) {

      if (!user.isActive) {
        continue;
      }

      const token =
        await this.jwt.signPasswordReset({
          id: user.id,
          companyId: user.companyId,
        });

      const resetUrl =
        `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;

      await this.email.sendPasswordReset(
        user.email,
        resetUrl,
      );

      await this.audit.log({
        companyId: user.companyId,
        userId: user.id,
        action: "PASSWORD_RESET_REQUESTED",
        entityType: "user",
        entityId: user.id,
        description: "Password reset requested",
        ipAddress,
        userAgent,
      });

    }

    return {
      success: true,
    };

  }


  async resetPassword(
    token: string,
    newPassword: string,
    userAgent?: string,
    ipAddress?: string,
  ) {

    let payload: {
      id: string;
      companyId: string;
    };

    try {

      payload =
        await this.jwt.verifyPasswordReset(
          token,
        );

    } catch {

      throw new BadRequestError(
        "Invalid or expired reset token",
      );

    }


    const user =
      await this.userRepo.findById(
        payload.id,
      );

    if (!user || !user.isActive) {

      throw new BadRequestError(
        "Invalid or expired reset token",
      );

    }


    const newHash =
      await this.password.hash(
        newPassword,
      );


    await this.userRepo.update(
      user.id,
      {
        passwordHash: newHash,
      },
    );


    // Invalidate every session so all devices must re-authenticate.
    await this.sessionService.revokeAllSessions(
      user.id,
    );


    await this.audit.log({
      companyId: user.companyId,
      userId: user.id,
      action: "PASSWORD_RESET",
      entityType: "user",
      entityId: user.id,
      description: "Password reset via email link",
      ipAddress,
      userAgent,
    });


    return {
      success: true,
    };

  }


}
