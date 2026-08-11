import {
  NotFoundError,
  UnauthorizedError,
} from "@onetok/shared";

import type {
  SessionRepository,
} from "../repositories/session.repository.js";

import type {
  LoginAttemptRepository,
} from "../repositories/login-attempt.repository.js";

import type {
  UserRepository,
} from "../repositories/user.repository.js";

import {
  PasswordService,
} from "./password.service.js";


const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export class SessionService {


  constructor(

    private readonly sessionRepo:
      SessionRepository,

    private readonly loginAttemptRepo:
      LoginAttemptRepository,

    private readonly userRepo:
      UserRepository,

    private readonly password:
      PasswordService,

  ) {}



  async createSession(
    userId: string,
    refreshTokenHash: string,
    userAgent?: string,
    ipAddress?: string,
    id?: string,
  ) {

    const expiresAt = new Date(
      Date.now() +
      7 * 24 * 60 * 60 * 1000,
    );


    return this.sessionRepo.create({
      ...(id ? { id } : {}),
      userId,
      refreshTokenHash,
      userAgent: userAgent || null,
      ipAddress: ipAddress || null,
      expiresAt,
    });

  }



  async revokeSession(
    sessionId: string,
    userId: string,
  ) {

    const session =
      await this.sessionRepo.findById(
        sessionId,
      );


    if (
      !session ||
      session.userId !== userId
    ) {

      throw new NotFoundError(
        "Session not found",
      );

    }


    await this.sessionRepo.revoke(
      sessionId,
    );

  }



  async revokeAllSessions(
    userId: string,
  ) {

    await this.sessionRepo.revokeAllForUser(
      userId,
    );

  }



  async listSessions(
    userId: string,
  ) {

    return this.sessionRepo.findActiveByUserId(
      userId,
    );

  }



  async recordLoginAttempt(
    email: string,
    success: boolean,
    failureReason?: string,
    companyId?: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {

    return this.loginAttemptRepo.create({
      email,
      success,
      failureReason: failureReason || null,
      companyId: companyId || null,
      userId: userId || null,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
    });

  }



  async checkLoginAllowed(
    email: string,
  ) {

    const since =
      new Date(
        Date.now() -
        LOCKOUT_MINUTES * 60 * 1000,
      );


    const failures =
      await this.loginAttemptRepo.countRecentFailures(
        email,
        since,
      );


    if (failures >= MAX_LOGIN_ATTEMPTS) {

      throw new UnauthorizedError(
        `Too many failed attempts. Try again in ${LOCKOUT_MINUTES} minutes.`,
      );

    }

  }


  /**
   * Validate a refresh token against its persisted session: the session must
   * exist, belong to the user, not be revoked, not be expired, and the token
   * must match the stored hash. Any mismatch invalidates the session.
   */
  async validateRefresh(
    sessionId: string,
    userId: string,
    refreshToken: string,
  ) {

    const session =
      await this.sessionRepo.findById(
        sessionId,
      );


    if (
      !session ||
      session.userId !== userId ||
      session.isRevoked ||
      session.expiresAt.getTime() < Date.now()
    ) {

      throw new UnauthorizedError(
        "Invalid refresh token",
      );

    }


    const valid =
      await this.password.verify(
        refreshToken,
        session.refreshTokenHash,
      );


    if (!valid) {

      // Token reuse or theft: kill the session so the attacker cannot
      // keep refreshing with the same token.
      await this.sessionRepo.revoke(
        sessionId,
      );


      throw new UnauthorizedError(
        "Invalid refresh token",
      );

    }


    return session;

  }


  /**
   * Rotate a session: revoke the current one and issue a fresh session bound
   * to the new refresh token hash. Returns the new session.
   */
  async rotateSession(
    sessionId: string,
    userId: string,
    newRefreshTokenHash: string,
    userAgent?: string,
    ipAddress?: string,
    newId?: string,
  ) {

    await this.sessionRepo.revoke(
      sessionId,
    );


    return this.createSession(
      userId,
      newRefreshTokenHash,
      userAgent,
      ipAddress,
      newId,
    );

  }


}
