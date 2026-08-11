import { describe, expect, test } from "bun:test";

import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { JwtService } from "../modules/auth/services/jwt.service.js";
import type { JwtPayload } from "../modules/auth/services/jwt.service.js";

const jwtService = new JwtService();

const accessPayload = {
  id: "user-1",
  companyId: "company-1",
  branchId: null,
  sessionId: "session-1",
};

describe("JwtService", () => {
  test("signs and verifies an access token", async () => {
    const token = await jwtService.sign(accessPayload);
    const decoded = await jwtService.verify(token);
    expect(decoded.id).toBe("user-1");
    expect(decoded.companyId).toBe("company-1");
    expect(decoded.sessionId).toBe("session-1");
    expect((decoded as JwtPayload & { type?: string }).type).toBeUndefined();
  });

  test("verifyAccess rejects refresh tokens used as access tokens", async () => {
    const refresh = await jwtService.signRefresh(accessPayload);
    await expect(jwtService.verifyAccess(refresh)).rejects.toThrow();
  });

  test("verifyAccess rejects invite tokens used as access tokens", async () => {
    const invite = await jwtService.signInvite({
      email: "a@b.com",
      companyId: "company-1",
      role: "member",
    });
    await expect(jwtService.verifyAccess(invite)).rejects.toThrow();
  });

  test("verifyAccess rejects temp tokens used as access tokens", async () => {
    const temp = await jwtService.signTemp({
      id: "user-1",
      companyId: "company-1",
    });
    await expect(jwtService.verifyAccess(temp)).rejects.toThrow();
  });

  test("refresh tokens must carry the refresh type", async () => {
    const refresh = await jwtService.signRefresh(accessPayload);
    const decoded = await jwtService.verifyRefresh(refresh);
    expect(decoded.sessionId).toBe("session-1");
  });

  test("verifyRefresh rejects access tokens", async () => {
    const access = await jwtService.sign(accessPayload);
    await expect(jwtService.verifyRefresh(access)).rejects.toThrow();
  });

  test("tokens signed with a different algorithm are rejected", async () => {
    const token = jwt.sign(accessPayload, env.JWT_SECRET, {
      algorithm: "none",
      expiresIn: "1h",
    });
    await expect(jwtService.verifyAccess(token)).rejects.toThrow();
  });

  test("expired tokens are rejected", async () => {
    const expired = jwt.sign(accessPayload, env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: "-1s",
    });
    await expect(jwtService.verifyAccess(expired)).rejects.toThrow();
  });

  test("temp tokens expire quickly (5 minutes)", async () => {
    const temp = jwt.decode(await jwtService.signTemp({ id: "u", companyId: "c" }));
    const exp = (temp as { exp: number }).exp;
    const ttl = exp * 1000 - Date.now();
    expect(ttl).toBeGreaterThan(4 * 60 * 1000);
    expect(ttl).toBeLessThanOrEqual(5 * 60 * 1000 + 1000);
  });

  test("SSE tickets carry the sse type", async () => {
    const ticket = await jwtService.signSseTicket(accessPayload);
    const decoded = await jwtService.verifySse(ticket);
    expect(decoded.id).toBe("user-1");
    expect(decoded.companyId).toBe("company-1");
    expect(decoded.sessionId).toBe("session-1");
    expect(decoded.type).toBe("sse");
  });

  test("verifySse rejects access tokens", async () => {
    const access = await jwtService.sign(accessPayload);
    await expect(jwtService.verifySse(access)).rejects.toThrow();
  });

  test("verifySse rejects refresh tokens", async () => {
    const refresh = await jwtService.signRefresh(accessPayload);
    await expect(jwtService.verifySse(refresh)).rejects.toThrow();
  });

  test("verifySse rejects temp tokens", async () => {
    const temp = await jwtService.signTemp({ id: "user-1", companyId: "company-1" });
    await expect(jwtService.verifySse(temp)).rejects.toThrow();
  });

  test("SSE tickets expire quickly (1 minute)", async () => {
    const decoded = jwt.decode(await jwtService.signSseTicket(accessPayload));
    const exp = (decoded as { exp: number }).exp;
    const ttl = exp * 1000 - Date.now();
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60 * 1000 + 1000);
  });
});
