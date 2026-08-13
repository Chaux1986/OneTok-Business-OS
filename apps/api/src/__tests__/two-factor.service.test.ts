import { describe, expect, test, beforeEach } from "bun:test";

import * as otplib from "otplib";

import { BadRequestError, NotFoundError } from "@onetok/shared";

import { PasswordService } from "../modules/auth/services/password.service.js";
import { JwtService } from "../modules/auth/services/jwt.service.js";
import { TwoFactorService } from "../modules/auth/services/two-factor.service.js";
import { decryptSecret } from "../modules/common/encryption.js";
import type { UserRepository } from "../modules/auth/repositories/user.repository.js";

const password = new PasswordService();

type UserRow = {
  id: string;
  companyId: string;
  email: string;
  twoFactorEnabled: boolean;
  twoFactorSecret: string | null;
  passwordHash: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

function makeRepo(user: UserRow) {
  return {
    findById: async (id: string) => (id === user.id ? user : null),
    update: async (_id: string, data: Partial<UserRow>) => {
      Object.assign(user, data);
      return user;
    },
  } as unknown as UserRepository;
}

const twoFactor = new TwoFactorService(
  {} as unknown as UserRepository,
  password,
  new JwtService(),
);

describe("TwoFactorService", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = "test-encryption-key";
  });

  test("stores the secret encrypted at rest but returns it once for setup", async () => {
    const user: UserRow = {
      id: "user-1",
      companyId: "company-1",
      email: "admin@onetok.com",
      twoFactorEnabled: false,
      twoFactorSecret: null,
      passwordHash: await password.hash("Curr3nt!Pass"),
      firstName: "Admin",
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const svc = new TwoFactorService(makeRepo(user), password, new JwtService());

    const result = await svc.setup("user-1", "admin@onetok.com", "Curr3nt!Pass");

    expect(result.secret).toBeTruthy();
    expect(result.otpauth).toContain("otpauth://");
    expect(user.twoFactorSecret).toMatch(/^enc:v1:/);
    expect(user.twoFactorSecret).not.toBe(result.secret);
    expect(decryptSecret(user.twoFactorSecret!)).toBe(result.secret);
  });

  test("enable accepts a valid code and rejects an invalid one", async () => {
    const secret = otplib.generateSecret();
    const user: UserRow = {
      id: "user-1",
      companyId: "company-1",
      email: "admin@onetok.com",
      twoFactorEnabled: false,
      twoFactorSecret: null,
      passwordHash: await password.hash("Curr3nt!Pass"),
      firstName: "Admin",
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const svc = new TwoFactorService(makeRepo(user), password, new JwtService());

    const setup = await svc.setup("user-1", "admin@onetok.com", "Curr3nt!Pass");
    const validCode = await otplib.generate({ secret: setup.secret });

    await expect(svc.enable("user-1", validCode)).resolves.toEqual({ enabled: true });
    expect(user.twoFactorEnabled).toBe(true);

    await expect(svc.enable("user-1", "000000")).rejects.toBeInstanceOf(BadRequestError);
  });

  test("verifyLogin works with the encrypted secret", async () => {
    const user: UserRow = {
      id: "user-1",
      companyId: "company-1",
      email: "admin@onetok.com",
      twoFactorEnabled: false,
      twoFactorSecret: null,
      passwordHash: await password.hash("Curr3nt!Pass"),
      firstName: "Admin",
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const svc = new TwoFactorService(makeRepo(user), password, new JwtService());

    const setup = await svc.setup("user-1", "admin@onetok.com", "Curr3nt!Pass");
    const enableCode = await otplib.generate({ secret: setup.secret });
    await svc.enable("user-1", enableCode);

    const verifyCode = await otplib.generate({ secret: setup.secret });
    await expect(svc.verifyLogin("user-1", verifyCode)).resolves.toBe(true);
    await expect(svc.verifyLogin("user-1", "000000")).rejects.toBeInstanceOf(BadRequestError);
  });

  test("supports legacy plaintext secrets stored before encryption", async () => {
    const secret = otplib.generateSecret();
    const user: UserRow = {
      id: "user-1",
      companyId: "company-1",
      email: "admin@onetok.com",
      twoFactorEnabled: true,
      twoFactorSecret: secret,
      passwordHash: await password.hash("Curr3nt!Pass"),
      firstName: "Admin",
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const svc = new TwoFactorService(makeRepo(user), password, new JwtService());

    const validCode = await otplib.generate({ secret });

    await expect(svc.verifyLogin("user-1", validCode)).resolves.toBe(true);
  });

  test("rejects an invalid password during setup", async () => {
    const user: UserRow = {
      id: "user-1",
      companyId: "company-1",
      email: "admin@onetok.com",
      twoFactorEnabled: false,
      twoFactorSecret: null,
      passwordHash: await password.hash("Curr3nt!Pass"),
      firstName: "Admin",
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const svc = new TwoFactorService(makeRepo(user), password, new JwtService());

    await expect(
      svc.setup("user-1", "admin@onetok.com", "Wrong!Pass"),
    ).rejects.toThrow();
  });

  test("rejects enable for a user without a generated secret", async () => {
    const user: UserRow = {
      id: "user-1",
      companyId: "company-1",
      email: "admin@onetok.com",
      twoFactorEnabled: false,
      twoFactorSecret: null,
      passwordHash: await password.hash("Curr3nt!Pass"),
      firstName: "Admin",
      lastName: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const svc = new TwoFactorService(makeRepo(user), password, new JwtService());

    await expect(svc.enable("user-1", "123456")).rejects.toBeInstanceOf(BadRequestError);
    await expect(svc.verifyLogin("user-1", "123456")).rejects.toBeInstanceOf(BadRequestError);
    await expect(svc.disable("ghost", "Curr3nt!Pass")).rejects.toBeInstanceOf(NotFoundError);
  });
});
