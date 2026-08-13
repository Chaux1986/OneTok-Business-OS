import * as otplib from "otplib";
import { UnauthorizedError, BadRequestError, NotFoundError } from "@onetok/shared";
import type { UserRepository } from "../repositories/user.repository.js";
import type { PasswordService } from "./password.service.js";
import type { JwtService } from "./jwt.service.js";
import { encryptSecret, decryptSecret } from "../../common/encryption.js";

export class TwoFactorService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly password: PasswordService,
    private readonly jwt: JwtService,
  ) {}

  generateSecret(email: string) {
    const secret = otplib.generateSecret();
    const otpauth = otplib.generateURI({ issuer: "OneTok Ledger", label: email, secret, strategy: "totp" });
    return { secret, otpauth };
  }

  async verifyToken(secret: string, token: string) {
    try {
      const result = await otplib.verify({ token, secret });
      return result.valid === true;
    } catch {
      return false;
    }
  }

  async setup(userId: string, email: string, password: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError("User not found");
    if (user.twoFactorEnabled) throw new BadRequestError("2FA is already enabled");

    const valid = await this.password.verify(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Password is incorrect");

    const { secret, otpauth } = this.generateSecret(email);
    await this.userRepo.update(userId, { twoFactorSecret: encryptSecret(secret) });
    return { secret, otpauth };
  }

  async enable(userId: string, token: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError("User not found");
    if (!user.twoFactorSecret) throw new BadRequestError("2FA not set up yet. Generate a secret first.");
    if (user.twoFactorEnabled) throw new BadRequestError("2FA is already enabled");

    const secret = decryptSecret(user.twoFactorSecret);
    const valid = await this.verifyToken(secret, token);
    if (!valid) throw new BadRequestError("Invalid 2FA token");

    await this.userRepo.update(userId, { twoFactorEnabled: true });
    return { enabled: true };
  }

  async disable(userId: string, password: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError("User not found");

    const valid = await this.password.verify(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Password is incorrect");

    await this.userRepo.update(userId, { twoFactorSecret: null, twoFactorEnabled: false });
    return { enabled: false };
  }

  async verifyLogin(userId: string, token: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError("User not found");
    if (!user.twoFactorSecret || !user.twoFactorEnabled) {
      throw new BadRequestError("2FA is not enabled for this user");
    }

    const secret = decryptSecret(user.twoFactorSecret);
    const valid = await this.verifyToken(secret, token);
    if (!valid) throw new BadRequestError("Invalid 2FA token");
    return true;
  }
}
