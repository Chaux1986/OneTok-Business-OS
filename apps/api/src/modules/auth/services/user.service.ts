import {
  ConflictError,
  NotFoundError,
} from "@onetok/shared";

import {
  db,
  roles,
  permissions,
  rolePermissions,
  userRoles,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";

import type {
  UserRepository,
} from "../repositories/user.repository.js";

import type {
  UserRoleRepository,
} from "../repositories/user-role.repository.js";

import type {
  RoleRepository,
} from "../repositories/role.repository.js";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


export class UserService {


  constructor(

    private readonly userRepo:
      UserRepository,

    private readonly userRoleRepo:
      UserRoleRepository,

    private readonly roleRepo:
      RoleRepository,

  ) {}



  async listByCompany(
    companyId: string,
    pagination?: PaginationQuery,
  ) {

    const [data, total] =
      await Promise.all([
        this.userRepo.findByCompanyId(
          companyId,
          pagination,
        ),
        this.userRepo.countByCompanyId(
          companyId,
        ),
      ]);

    const { page = 1, limit = 25 } =
      pagination ?? {};

    return {
      data: data.map(
        ({
          passwordHash,
          ...user
        }) => user,
      ),
      meta: {
        total,
        page,
        limit,
        totalPages:
          Math.ceil(total / limit),
      },
    };

  }



  async getById(
    id: string,
    companyId: string,
  ) {

    const user =
      await this.userRepo.findById(
        id,
      );


    if (
      !user ||
      user.companyId !== companyId
    ) {

      throw new NotFoundError(
        "User not found",
      );

    }


    const {
      passwordHash,
      ...safe
    } = user;


    return safe;

  }



  async update(
    id: string,
    data: {
      firstName?: string;
      lastName?: string | null;
      isActive?: boolean;
      branchId?: string | null;
    },
    companyId: string,
  ) {

    const existing =
      await this.userRepo.findById(
        id,
      );


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "User not found",
      );

    }


    const updated =
      await this.userRepo.update(
        id,
        data,
      );


    if (!updated) {

      return null;

    }


    const {
      passwordHash,
      ...safe
    } = updated;


    return safe;

  }



  async getRoles(
    userId: string,
    companyId: string,
  ) {

    const user =
      await this.userRepo.findById(
        userId,
      );


    if (
      !user ||
      user.companyId !== companyId
    ) {

      throw new NotFoundError(
        "User not found",
      );

    }


    const userRoles =
      await this.userRoleRepo.findByUserId(
        userId,
      );


    const roleIds =
      userRoles.map(
        (ur) => ur.roleId,
      );


    if (roleIds.length === 0) {

      return [];

    }


    const allRoles =
      await Promise.all(
        roleIds.map(
          (id) =>
            this.roleRepo.findById(
              id,
            ),
        ),
      );


    return allRoles.filter(
      Boolean,
    );

  }



  async assignRole(
    userId: string,
    roleId: string,
    companyId: string,
  ) {

    const user =
      await this.userRepo.findById(
        userId,
      );


    if (
      !user ||
      user.companyId !== companyId
    ) {

      throw new NotFoundError(
        "User not found",
      );

    }


    const role =
      await this.roleRepo.findById(
        roleId,
      );


    if (
      !role ||
      role.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Role not found",
      );

    }


    const alreadyAssigned =
      await this.userRoleRepo.isAssigned(
        userId,
        roleId,
      );


    if (alreadyAssigned) {

      throw new ConflictError(
        "Role already assigned to user",
      );

    }


    return this.userRoleRepo.assign(
      userId,
      roleId,
    );

  }



  async removeRole(
    userId: string,
    roleId: string,
    companyId: string,
  ) {

    const user =
      await this.userRepo.findById(
        userId,
      );


    if (
      !user ||
      user.companyId !== companyId
    ) {

      throw new NotFoundError(
        "User not found",
      );

    }


    await this.userRoleRepo.remove(
      userId,
      roleId,
    );

  }



  async hasPermission(
    userId: string,
    companyId: string,
    permissionName: string,
  ) {

    const [result] =
      await db
        .select({
          id: permissions.id,
        })
        .from(userRoles)
        .innerJoin(
          roles,
          eq(
            roles.id,
            userRoles.roleId,
          ),
        )
        .innerJoin(
          rolePermissions,
          eq(
            rolePermissions.roleId,
            roles.id,
          ),
        )
        .innerJoin(
          permissions,
          eq(
            permissions.id,
            rolePermissions.permissionId,
          ),
        )
        .where(
          and(
            eq(
              userRoles.userId,
              userId,
            ),
            eq(
              roles.companyId,
              companyId,
            ),
            eq(
              permissions.name,
              permissionName,
            ),
          ),
        )
        .limit(1);


    return Boolean(result);

  }


}
