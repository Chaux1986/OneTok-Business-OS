import { describe, expect, test } from "bun:test";

import { PasswordService } from "../modules/auth/services/password.service.js";

const passwordService = new PasswordService();

describe("PasswordService", () => {
  test("hashes and verifies a password", async () => {
    const hash = await passwordService.hash("S3cure!Pass123");
    expect(hash).toContain("$argon2");
    expect(await passwordService.verify("S3cure!Pass123", hash)).toBe(true);
  });

  test("rejects an incorrect password", async () => {
    const hash = await passwordService.hash("S3cure!Pass123");
    expect(await passwordService.verify("wrong-password", hash)).toBe(false);
  });

  test("produces unique hashes for the same password", async () => {
    const [a, b] = await Promise.all([
      passwordService.hash("S3cure!Pass123"),
      passwordService.hash("S3cure!Pass123"),
    ]);
    expect(a).not.toBe(b);
  });

  test("verifies a password against a pre-computed hash", async () => {
    const hash = await passwordService.hash("An0ther!Pass");
    expect(await passwordService.verify("An0ther!Pass", hash)).toBe(true);
  });
});
