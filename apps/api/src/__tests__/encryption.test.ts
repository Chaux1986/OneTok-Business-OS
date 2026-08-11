import { describe, test, expect, beforeEach } from "bun:test";
import { encryptSecret, decryptSecret } from "../modules/common/encryption.js";

describe("credential encryption at rest", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = "test-encryption-key";
  });

  test("encrypts and round-trips a secret", () => {
    const secret = "Bearer sk-secret-123";
    const encrypted = encryptSecret(secret);
    expect(encrypted).toMatch(/^enc:v1:/);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  test("produces distinct ciphertext for the same secret (random IV)", () => {
    expect(encryptSecret("same")).not.toBe(encryptSecret("same"));
  });

  test("passes through legacy plaintext values unchanged", () => {
    expect(decryptSecret("plain-old-value")).toBe("plain-old-value");
  });

  test("throws a clear error when the key is missing", () => {
    delete process.env.ENCRYPTION_KEY;
    expect(() => encryptSecret("x")).toThrow(/ENCRYPTION_KEY/);
  });
});
