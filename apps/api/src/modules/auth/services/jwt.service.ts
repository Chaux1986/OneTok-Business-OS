import jwt from "jsonwebtoken";

import {
  env,
} from "../../../config/env.js";


export interface JwtPayload {

  id: string;

  companyId: string;

  branchId: string | null;

  sessionId: string;

}


export interface InvitePayload {

  email: string;

  companyId: string;

  role: string;

}


export class JwtService {

  private readonly algorithm = "HS256" as const;


  async sign(
    payload: JwtPayload,
  ): Promise<string> {


    return jwt.sign(
      payload,
      env.JWT_SECRET,
      {
        algorithm: this.algorithm,
        expiresIn: "15m",
      },
    );

  }



  async verify(
    token: string,
  ): Promise<JwtPayload> {


    return jwt.verify(
      token,
      env.JWT_SECRET,
      {
        algorithms: [this.algorithm],
      },
    ) as JwtPayload;


  }



  /**
   * Verify an access token. Rejects any token that carries a `type` claim
   * (refresh, invite or temp), so alternate token kinds can never be used
   * as access tokens.
   */
  async verifyAccess(
    token: string,
  ): Promise<JwtPayload> {

    const decoded = await this.verify(
      token,
    ) as JwtPayload & {
      type?: string;
    };
    if (decoded.type !== undefined) {

      throw new Error(
        "Not an access token",
      );

    }


    return decoded;

  }



  async signRefresh(
    payload: JwtPayload,
  ): Promise<string> {


    return jwt.sign(
      {
        ...payload,
        type: "refresh",
      },
      env.JWT_SECRET,
      {
        algorithm: this.algorithm,
        expiresIn: "30d",
      },
    );

  }



  async verifyRefresh(
    token: string,
  ): Promise<JwtPayload & { type: "refresh" }> {


    const decoded = jwt.verify(
      token,
      env.JWT_SECRET,
      {
        algorithms: [this.algorithm],
      },
    ) as JwtPayload & {
      type?: string;
    };


    if (decoded.type !== "refresh") {

      throw new Error(
        "Invalid refresh token",
      );

    }


    return decoded as JwtPayload & { type: "refresh" };

  }



  async signInvite(
    payload: InvitePayload,
  ): Promise<string> {


    return jwt.sign(
      {
        ...payload,
        type: "invite",
      },
      env.JWT_SECRET,
      {
        algorithm: this.algorithm,
        expiresIn: "7d",
      },
    );

  }



  async verifyInvite(
    token: string,
  ): Promise<InvitePayload & { type: "invite" }> {


    const decoded = jwt.verify(
      token,
      env.JWT_SECRET,
      {
        algorithms: [this.algorithm],
      },
    ) as InvitePayload & {
      type?: string;
    };


    if (decoded.type !== "invite") {

      throw new Error(
        "Invalid invitation token",
      );

    }


    return decoded as InvitePayload & { type: "invite" };

  }


  async signTemp(
    payload: { id: string; companyId: string },
  ): Promise<string> {

    return jwt.sign(
      {
        ...payload,
        type: "temp",
      },
      env.JWT_SECRET,
      {
        algorithm: this.algorithm,
        expiresIn: "5m",
      },
    );

  }


  async verifyTemp(
    token: string,
  ): Promise<{ id: string; companyId: string; type: "temp" }> {

    const decoded = jwt.verify(
      token,
      env.JWT_SECRET,
      {
        algorithms: [this.algorithm],
      },
    ) as { id: string; companyId: string; type?: string };

    if (decoded.type !== "temp") {
      throw new Error("Invalid temp token");
    }

    return decoded as { id: string; companyId: string; type: "temp" };

  }


  async signPasswordReset(
    payload: { id: string; companyId: string },
  ): Promise<string> {

    return jwt.sign(
      {
        ...payload,
        type: "reset",
      },
      env.JWT_SECRET,
      {
        algorithm: this.algorithm,
        expiresIn: "1h",
      },
    );

  }


  async verifyPasswordReset(
    token: string,
  ): Promise<{ id: string; companyId: string; type: "reset" }> {

    const decoded = jwt.verify(
      token,
      env.JWT_SECRET,
      {
        algorithms: [this.algorithm],
      },
    ) as { id: string; companyId: string; type?: string };

    if (decoded.type !== "reset") {
      throw new Error("Invalid reset token");
    }

    return decoded as { id: string; companyId: string; type: "reset" };

  }


  async signSseTicket(
    payload: JwtPayload,
  ): Promise<string> {

    return jwt.sign(
      {
        ...payload,
        type: "sse",
      },
      env.JWT_SECRET,
      {
        algorithm: this.algorithm,
        expiresIn: "1m",
      },
    );

  }


  async verifySse(
    token: string,
  ): Promise<JwtPayload & { type: "sse" }> {

    const decoded = jwt.verify(
      token,
      env.JWT_SECRET,
      {
        algorithms: [this.algorithm],
      },
    ) as JwtPayload & { type?: string };

    if (decoded.type !== "sse") {
      throw new Error("Invalid SSE ticket");
    }

    return decoded as JwtPayload & { type: "sse" };

  }


}
