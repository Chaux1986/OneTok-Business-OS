import { describe, expect, test } from "bun:test";

import { UnauthorizedError, BadRequestError } from "@onetok/shared";

import { PasswordService } from "../modules/auth/services/password.service.js";
import { JwtService } from "../modules/auth/services/jwt.service.js";
import { AuthService } from "../modules/auth/services/auth.service.js";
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

function buildAuth(userRepo: UserRepository, session: SessionService, audit: AuditService = noopAudit) {
  return new AuthService(userRepo, password, jwt, session, audit, noopUserService, noopTwoFactor);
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
