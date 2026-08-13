import {
  db,
  users,
  permissions,
} from "@onetok/db";

import {
  ConflictError,
  NotFoundError,
} from "@onetok/shared";

import {
  getOrCreateDefaultBranch,
  getOrCreateRole,
  assignRoleToUser,
  memberPermissionNames,
} from "./access-bootstrap.js";

import type {
  UserRepository,
} from "../repositories/user.repository.js";

import type {
  PasswordService,
} from "./password.service.js";

import type {
  JwtService,
} from "./jwt.service.js";

import type {
  OutboundEmailService,
} from "../../notifications/services/outbound-email.service.js";

import {
  env,
} from "../../../config/env.js";


export class InvitationService {


  constructor(

    private readonly userRepo:
      UserRepository,

    private readonly password:
      PasswordService,

    private readonly jwt:
      JwtService,

    private readonly email:
      OutboundEmailService,

  ) {}



  async invite(
    email: string,
    companyId: string,
    role: "admin" | "member",
  ) {

    const existing =
      await this.userRepo.findByCompanyIdAndEmail(
        companyId,
        email,
      );


    if (existing) {

      throw new ConflictError(
        "Email already registered in this company",
      );

    }


    const token =
      await this.jwt.signInvite({
        email,
        companyId,
        role,
      });


    const inviteUrl =
      `${env.APP_URL}/accept-invite?token=${encodeURIComponent(token)}`;


    await this.email.sendInvite(
      email,
      inviteUrl,
    );


    return {
      email,
    };

  }



  async acceptInvite(
    token: string,
    password: string,
    firstName: string,
    lastName?: string,
  ) {

    let payload: {
      email: string;
      companyId: string;
      role: string;
    };


    try {

      payload =
        await this.jwt.verifyInvite(
          token,
        );

    } catch {

      throw new NotFoundError(
        "Invalid or expired invitation",
      );

    }


    const existing =
      await this.userRepo.findByCompanyIdAndEmail(
        payload.companyId,
        payload.email,
      );


    if (existing) {

      throw new ConflictError(
        "Email already registered in this company",
      );

    }


    const passwordHash =
      await this.password.hash(
        password,
      );


    const result =
      await db.transaction(
        async (tx) => {

          const branch =
            await getOrCreateDefaultBranch(
              tx,
              payload.companyId,
            );

          const [user] =
            await tx
              .insert(users)
              .values({
                email:
                  payload.email,
                passwordHash,
                firstName,
                lastName:
                  lastName || null,
                companyId:
                  payload.companyId,
                branchId:
                  branch.id,
              })
              .returning();

          const allNames =
            await tx
              .select()
              .from(permissions);

          const isAdmin =
            payload.role ===
            "admin";

          const role =
            await getOrCreateRole(
              tx,
              payload.companyId,
              isAdmin
                ? "Admin"
                : "Member",
              isAdmin
                ? "Full system access"
                : "Operational access",
              isAdmin
                ? undefined
                : memberPermissionNames(
                    allNames.map(
                      (p) =>
                        p.name,
                    ),
                  ),
            );

          await assignRoleToUser(
            tx,
            user.id,
            role.id,
          );

          return user;

        },
      );


    const {
      passwordHash: _,
      ...safe
    } = result;


    return safe;

  }


}
