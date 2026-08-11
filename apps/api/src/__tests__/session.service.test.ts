import { describe, expect, test } from "bun:test";

import { UnauthorizedError } from "@onetok/shared";

import { PasswordService } from "../modules/auth/services/password.service.js";
import { SessionService } from "../modules/auth/services/session.service.js";
import type { SessionRepository } from "../modules/auth/repositories/session.repository.js";
import type { LoginAttemptRepository } from "../modules/auth/repositories/login-attempt.repository.js";
import type { UserRepository } from "../modules/auth/repositories/user.repository.js";

const password = new PasswordService();

type SessionRow = {
  id: string;
  userId: string;
  isRevoked: boolean;
  expiresAt: Date;
  refreshTokenHash: string;
};

function makeSessionRepo(rows: SessionRow[]) {
  return {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    revoke: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      if (row) row.isRevoked = true;
    },
    revokeAllForUser: async (userId: string) => {
      for (const row of rows) if (row.userId === userId) row.isRevoked = true;
    },
    create: async (data: { id?: string; userId: string; refreshTokenHash: string; expiresAt: Date }) => {
      const row: SessionRow = {
        id: data.id ?? `session-${rows.length + 1}`,
        userId: data.userId,
        isRevoked: false,
        expiresAt: data.expiresAt,
        refreshTokenHash: data.refreshTokenHash,
      };
      rows.push(row);
      return row;
    },
    findActiveByUserId: async () => [],
    findByUserId: async () => [],
    touch: async () => {},
  } as unknown as SessionRepository;
}

function makeLoginAttemptRepo(): LoginAttemptRepository & {
  setCount: (n: number) => void;
  lastSince: () => Date | null;
} {
  let lastSince: Date | null = null;
  let count = 0;
  const fake = {
    countRecentFailures: async (_email: string, since: Date) => {
      lastSince = since;
      return count;
    },
    create: async () => ({} as never),
    findByEmail: async () => [],
    setCount: (n: number) => {
      count = n;
    },
    lastSince: () => lastSince,
  };
  return fake as unknown as LoginAttemptRepository & {
    setCount: (n: number) => void;
    lastSince: () => Date | null;
  };
}

const emptyUserRepo = {} as unknown as UserRepository;

describe("SessionService", () => {
  test("checkLoginAllowed passes a 15-minute cutoff to the repository", async () => {
    const repo = makeLoginAttemptRepo();
    const service = new SessionService(makeSessionRepo([]), repo, emptyUserRepo, password);
    repo.setCount(0);
    await service.checkLoginAllowed("a@b.com");
    const since = repo.lastSince();
    expect(since).not.toBeNull();
    const age = Date.now() - since!.getTime();
    expect(age).toBeGreaterThan(14 * 60 * 1000);
    expect(age).toBeLessThanOrEqual(15 * 60 * 1000 + 1000);
  });

  test("checkLoginAllowed throws after MAX_LOGIN_ATTEMPTS failures", async () => {
    const repo = makeLoginAttemptRepo();
    repo.setCount(5);
    const service = new SessionService(makeSessionRepo([]), repo, emptyUserRepo, password);
    await expect(service.checkLoginAllowed("a@b.com")).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test("checkLoginAllowed allows logins below the threshold", async () => {
    const repo = makeLoginAttemptRepo();
    repo.setCount(4);
    const service = new SessionService(makeSessionRepo([]), repo, emptyUserRepo, password);
    await expect(service.checkLoginAllowed("a@b.com")).resolves.toBeUndefined();
  });

  test("revokeSession throws when the session belongs to another user", async () => {
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: false, expiresAt: new Date(Date.now() + 1000), refreshTokenHash: "h" },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    await expect(service.revokeSession("s1", "u2")).rejects.toThrow();
  });

  test("revokeSession revokes the caller's own session", async () => {
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: false, expiresAt: new Date(Date.now() + 1000), refreshTokenHash: "h" },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    await service.revokeSession("s1", "u1");
    expect(rows[0].isRevoked).toBe(true);
  });

  test("validateRefresh rejects a revoked session", async () => {
    const hash = await password.hash("refresh-token");
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: true, expiresAt: new Date(Date.now() + 1000), refreshTokenHash: hash },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    await expect(service.validateRefresh("s1", "u1", "refresh-token")).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test("validateRefresh rejects an expired session", async () => {
    const hash = await password.hash("refresh-token");
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: false, expiresAt: new Date(Date.now() - 1000), refreshTokenHash: hash },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    await expect(service.validateRefresh("s1", "u1", "refresh-token")).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test("validateRefresh rejects a token that does not match the session hash and revokes the session", async () => {
    const hash = await password.hash("real-token");
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: false, expiresAt: new Date(Date.now() + 1000), refreshTokenHash: hash },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    await expect(service.validateRefresh("s1", "u1", "replayed-token")).rejects.toBeInstanceOf(UnauthorizedError);
    expect(rows[0].isRevoked).toBe(true);
  });

  test("validateRefresh accepts the correct token", async () => {
    const hash = await password.hash("real-token");
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: false, expiresAt: new Date(Date.now() + 1000), refreshTokenHash: hash },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    const session = await service.validateRefresh("s1", "u1", "real-token");
    expect(session.id).toBe("s1");
  });

  test("rotateSession revokes the old session and creates a new one", async () => {
    const rows: SessionRow[] = [
      { id: "s1", userId: "u1", isRevoked: false, expiresAt: new Date(Date.now() + 1000), refreshTokenHash: "h" },
    ];
    const service = new SessionService(makeSessionRepo(rows), makeLoginAttemptRepo(), emptyUserRepo, password);
    const next = await service.rotateSession("s1", "u1", "new-hash");
    expect(rows[0].isRevoked).toBe(true);
    expect(next.id).not.toBe("s1");
    expect(next.refreshTokenHash).toBe("new-hash");
  });
});
