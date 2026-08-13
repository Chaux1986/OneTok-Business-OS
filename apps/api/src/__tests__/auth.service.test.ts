import { describe, expect, test } from "bun:test";

import { UnauthorizedError, BadRequestError } from "@onetok/shared";

import { PasswordService } from "../modules/auth/services/password.service.js";
import { JwtService } from "../modules/auth/services/jwt.service.js";
import { AuthService } from "../modules/auth/services/auth.service.js";
import { OutboundEmailService } from "../modules/notifications/services/outbound-email.service.js";
import type { EmailMessage } from "../modules/notifications/services/email-transport.js";
import type { UserRepository } from "../modules/auth/repositories/user.repository.js";
import type { SessionService } from "../modules/auth/services/session.service.js";
import type { AuditService } from "../modules/auth/services/audit.service.js";
import type { UserService } from "../modules/auth/services/user.service.js";
import type { TwoFactorService } from "../modules/auth/services/two-factor.service.js";

const password = new PasswordService();
const jwt = new JwtService();

const sessionId = "session-1";
const activeUser = {
  id: "user-1",
  companyId: "company-1",
  branchId: null,
  email: "admin@onetok.com",
  isActive: true,
  firstName: "Admin",
  lastName: "User",
  twoFactorEnabled: false,
  twoFactorSecret: null,
  passwordHash: "",
  createdAt: new Date(),
  updatedAt: new Date(),
};

type UserRow = typeof activeUser & { passwordHash: string };

function makeUserRepo(rows: UserRow[]) {
  return {
    findById: async (id: string) => rows.find((u) => u.id === id) ?? null,
    findByEmail: async (email: string) => rows.find((u) => u.email === email) ?? null,
    findAllByEmail: async (email: string) => rows.filter((u) => u.email === email),
    findByCompanyIdAndEmail: async (companyId: string, email: string) =>
      rows.find((u) => u.companyId === companyId && u.email === email) ?? null,
    update: async (id: string, data: Partial<UserRow>) => {
      const row = rows.find((u) => u.id === id);
      if (row) Object.assign(row, data);
      return row ?? null;
    },
    create: async () => ({} as never),
    delete: async () => {},
    findByCompanyId: async () => [],
    countByCompanyId: async () => 0,
    findByIdWithCompany: async () => null,
  } as unknown as UserRepository;
}

function makeSessionService(): SessionService & {
  calls: () => { rotate?: [string, string, string]; logout?: [string, string] };
  revokeAllCount: () => number;
} {
  const calls: { rotate?: [string, string, string]; logout?: [string, string] } = {};
  let revokedAll = 0;
  const fake = {
    validateRefresh: async (sid: string, _uid: string, _tok: string) => ({ id: sid, userId: "user-1" }),
    rotateSession: async (oldId: string, userId: string, newHash: string, _ua?: string, _ip?: string, newId?: string) => {
      calls.rotate = [oldId, userId, newHash];
      return { id: newId ?? "session-2", userId, refreshTokenHash: newHash };
    },
    revokeSession: async (sid: string, uid: string) => {
      calls.logout = [sid, uid];
    },
    revokeAllSessions: async () => {
      revokedAll += 1;
    },
    createSession: async (_uid: string, _hash: string) => ({ id: "session-1" }),
    checkLoginAllowed: async () => {},
    recordLoginAttempt: async () => {},
    revokeAllCount: () => revokedAll,
    calls: () => calls,
  };
  return fake as unknown as SessionService & {
    calls: () => { rotate?: [string, string, string]; logout?: [string, string] };
    revokeAllCount: () => number;
  };
}

const noopAudit = {
  log: async () => ({} as never),
  listByCompany: async () => [],
  listByUser: async () => [],
} as unknown as AuditService;

const noopUserService = {} as unknown as UserService;
const noopTwoFactor = {} as unknown as TwoFactorService;

function makeEmail() {
  const sent: EmailMessage[] = [];
  const service = new OutboundEmailService({
    send: async (message: EmailMessage) => {
      sent.push(message);
    },
  });
  return { service, sent };
}

function buildAuth(
  userRepo: UserRepository,
  session: SessionService,
  audit: AuditService = noopAudit,
  email: OutboundEmailService = new OutboundEmailService({ send: async () => {} }),
) {
  return new AuthService(userRepo, password, jwt, session, audit, noopUserService, noopTwoFactor, email);
}

describe("AuthService.refreshToken", () => {
  test("rotates the session and issues fresh tokens bound to the new session", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const userRepo = makeUserRepo(rows);
    const session = makeSessionService();
    const auth = buildAuth(userRepo, session);

    const oldRefresh = await jwt.signRefresh({
      id: "user-1",
      companyId: "company-1",
      branchId: null,
      sessionId,
    });

    const result = await auth.refreshToken(oldRefresh, "test-ua", "127.0.0.1");

    const access = await jwt.verifyAccess(result.token);
    expect(access.sessionId).toBeTruthy();

    const refreshed = await jwt.verifyRefresh(result.refreshToken);
    expect(refreshed.type).toBe("refresh");
    expect(refreshed.sessionId).toBe(access.sessionId);

    const [oldId, userId, hash] = session.calls().rotate!;
    expect(oldId).toBe("session-1");
    expect(userId).toBe("user-1");
    expect(hash).toBeTruthy();
  });

  test("rejects a tampered or invalid refresh token", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());
    await expect(auth.refreshToken("not-a-real-token")).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test("rejects refresh when the user is deactivated", async () => {
    const rows: UserRow[] = [
      { ...activeUser, passwordHash: await password.hash("Curr3nt!Pass"), isActive: false },
    ];
    const token = await jwt.signRefresh({ id: "user-1", companyId: "company-1", branchId: null, sessionId });
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());
    await expect(auth.refreshToken(token)).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe("AuthService.logout", () => {
  test("revokes only the current session", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const session = makeSessionService();
    const auth = buildAuth(makeUserRepo(rows), session);
    await auth.logout("user-1", "session-1");
    expect(session.calls().logout).toEqual(["session-1", "user-1"]);
    expect(session.revokeAllCount()).toBe(0);
  });

  test("revokes all sessions when no session id is provided", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const session = makeSessionService();
    const auth = buildAuth(makeUserRepo(rows), session);
    await auth.logout("user-1");
    expect(session.revokeAllCount()).toBe(1);
  });
});

describe("AuthService.changePassword", () => {
  test("changes the password and revokes all sessions", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const session = makeSessionService();
    const audits: unknown[] = [];
    const audit = {
      log: async (data: never) => {
        audits.push(data);
      },
      listByCompany: async () => [],
      listByUser: async () => [],
    } as unknown as AuditService;
    const auth = buildAuth(makeUserRepo(rows), session, audit);

    await auth.changePassword("user-1", "company-1", "Curr3nt!Pass", "New!Pass123", "127.0.0.1", "ua");

    expect(session.revokeAllCount()).toBe(1);
    expect(await password.verify("New!Pass123", rows[0].passwordHash)).toBe(true);
    expect(audits.length).toBe(1);
  });

  test("rejects an incorrect current password", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());
    await expect(
      auth.changePassword("user-1", "company-1", "Wrong!Pass", "New!Pass123"),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test("rejects reusing the current password", async () => {
    const rows: UserRow[] = [{ ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") }];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());
    await expect(
      auth.changePassword("user-1", "company-1", "Curr3nt!Pass", "Curr3nt!Pass"),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects when the user does not exist", async () => {
    const auth = buildAuth(makeUserRepo([]), makeSessionService());
    await expect(
      auth.changePassword("ghost", "company-1", "Curr3nt!Pass", "New!Pass123"),
    ).rejects.toThrow();
  });
});

describe("AuthService.login with per-company emails", () => {
  const sharedEmail = "shared@onetok.com";

  test("scopes login to the requested company", async () => {
    const rows: UserRow[] = [
      {
        ...activeUser,
        id: "user-1",
        companyId: "company-1",
        email: sharedEmail,
        twoFactorEnabled: true,
        passwordHash: await password.hash("Curr3nt!Pass"),
      },
      {
        ...activeUser,
        id: "user-2",
        companyId: "company-2",
        email: sharedEmail,
        twoFactorEnabled: true,
        passwordHash: await password.hash("Curr3nt!Pass"),
      },
    ];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());

    const result = await auth.login({ email: sharedEmail, password: "Curr3nt!Pass", companyId: "company-2" });

    expect(result).toHaveProperty("requiresTwoFactor", true);
    const loginResult = result as { user: { id: string } };
    expect(loginResult.user.id).toBe("user-2");
  });

  test("rejects a login with no company id when the email matches multiple companies", async () => {
    const rows: UserRow[] = [
      {
        ...activeUser,
        id: "user-1",
        companyId: "company-1",
        email: sharedEmail,
        twoFactorEnabled: true,
        passwordHash: await password.hash("Curr3nt!Pass"),
      },
      {
        ...activeUser,
        id: "user-2",
        companyId: "company-2",
        email: sharedEmail,
        twoFactorEnabled: true,
        passwordHash: await password.hash("Curr3nt!Pass"),
      },
    ];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());

    await expect(
      auth.login({ email: sharedEmail, password: "Curr3nt!Pass" }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects an unknown email", async () => {
    const auth = buildAuth(makeUserRepo([]), makeSessionService());

    await expect(
      auth.login({ email: "ghost@onetok.com", password: "Whatever!1" }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe("AuthService.requestPasswordReset", () => {
  test("emails a reset link to active accounts", async () => {
    const rows: UserRow[] = [
      { ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") },
    ];
    const { service: email, sent } = makeEmail();
    const auth = buildAuth(makeUserRepo(rows), makeSessionService(), noopAudit, email);

    const result = await auth.requestPasswordReset("admin@onetok.com");

    expect(result.success).toBe(true);
    expect(sent.length).toBe(1);
    expect(sent[0].to).toBe("admin@onetok.com");
    expect(sent[0].text).toContain("/reset-password?token=");
  });

  test("returns success without sending email for unknown addresses", async () => {
    const rows: UserRow[] = [
      { ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") },
    ];
    const { service: email, sent } = makeEmail();
    const auth = buildAuth(makeUserRepo(rows), makeSessionService(), noopAudit, email);

    const result = await auth.requestPasswordReset("ghost@onetok.com");

    expect(result.success).toBe(true);
    expect(sent.length).toBe(0);
  });

  test("skips deactivated accounts", async () => {
    const rows: UserRow[] = [
      { ...activeUser, isActive: false, passwordHash: await password.hash("Curr3nt!Pass") },
    ];
    const { service: email, sent } = makeEmail();
    const auth = buildAuth(makeUserRepo(rows), makeSessionService(), noopAudit, email);

    await auth.requestPasswordReset("admin@onetok.com");

    expect(sent.length).toBe(0);
  });
});

describe("AuthService.resetPassword", () => {
  test("updates the password and revokes all sessions", async () => {
    const rows: UserRow[] = [
      { ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") },
    ];
    const session = makeSessionService();
    const audits: unknown[] = [];
    const audit = {
      log: async (data: never) => {
        audits.push(data);
      },
      listByCompany: async () => [],
      listByUser: async () => [],
    } as unknown as AuditService;
    const auth = buildAuth(makeUserRepo(rows), session, audit);

    const token = await jwt.signPasswordReset({ id: "user-1", companyId: "company-1" });

    const result = await auth.resetPassword(token, "New!Pass123");

    expect(result.success).toBe(true);
    expect(await password.verify("New!Pass123", rows[0].passwordHash)).toBe(true);
    expect(session.revokeAllCount()).toBe(1);
    expect(audits.length).toBe(1);
  });

  test("rejects an invalid token", async () => {
    const rows: UserRow[] = [
      { ...activeUser, passwordHash: await password.hash("Curr3nt!Pass") },
    ];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());

    await expect(
      auth.resetPassword("not-a-real-token", "New!Pass123"),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects a token for a deactivated account", async () => {
    const rows: UserRow[] = [
      { ...activeUser, isActive: false, passwordHash: await password.hash("Curr3nt!Pass") },
    ];
    const auth = buildAuth(makeUserRepo(rows), makeSessionService());

    const token = await jwt.signPasswordReset({ id: "user-1", companyId: "company-1" });

    await expect(
      auth.resetPassword(token, "New!Pass123"),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
