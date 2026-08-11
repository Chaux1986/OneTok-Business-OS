import argon2 from "argon2";

export class PasswordService {
  /**
   * Hash a plain text password.
   */
  async hash(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  /**
   * Verify a password against its hash.
   */
  async verify(
    password: string,
    passwordHash: string,
  ): Promise<boolean> {
    return argon2.verify(passwordHash, password);
  }
}

export const passwordService = new PasswordService();
