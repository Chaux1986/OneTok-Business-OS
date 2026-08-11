import {
  ConflictError,
  NotFoundError,
  ForbiddenError,
} from "@onetok/shared";

import type {
  RoleRepository,
} from "../repositories/role.repository.js";

import type {
  RolePermissionRepository,
} from "../repositories/role-permission.repository.js";

import type {
  PermissionRepository,
} from "../repositories/permission.repository.js";


export class RoleService {


  constructor(

    private readonly roleRepo:
      RoleRepository,

    private readonly rolePermRepo:
      RolePermissionRepository,

    private readonly permRepo:
      PermissionRepository,

  ) {}



  async list(
    companyId: string,
  ) {

    return this.roleRepo
      .findByCompanyId(
        companyId,
      );

  }



  async getById(
    id: string,
    companyId: string,
  ) {

    const role =
      await this.roleRepo.findById(
        id,
      );


    if (
      !role ||
      role.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Role not found",
      );

    }


    return role;

  }



  async create(
    name: string,
    description: string | null,
    companyId: string,
  ) {

    const existing =
      await this.roleRepo.findByNameAndCompany(
        name,
        companyId,
      );


    if (existing) {

      throw new ConflictError(
        "Role name already exists",
      );

    }


    return this.roleRepo.create({
      name,
      description,
      companyId,
    });

  }



  async update(
    id: string,
    data: {
      name?: string;
      description?: string | null;
    },
    companyId: string,
  ) {

    const existing =
      await this.roleRepo.findById(
        id,
      );


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Role not found",
      );

    }


    if (data.name) {

      const duplicate =
        await this.roleRepo.findByNameAndCompany(
          data.name,
          companyId,
        );


      if (
        duplicate &&
        duplicate.id !== id
      ) {

        throw new ConflictError(
          "Role name already exists",
        );

      }

    }


    return this.roleRepo.update(
      id,
      data,
    );

  }



  async delete(
    id: string,
    companyId: string,
  ) {

    const existing =
      await this.roleRepo.findById(
        id,
      );


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Role not found",
      );

    }


    await this.roleRepo.delete(
      id,
    );

  }



  async assignPermission(
    roleId: string,
    permissionId: string,
    companyId: string,
  ) {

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


    const permission =
      await this.permRepo.findById(
        permissionId,
      );


    if (!permission) {

      throw new NotFoundError(
        "Permission not found",
      );

    }


    const alreadyAssigned =
      await this.rolePermRepo.isAssigned(
        roleId,
        permissionId,
      );


    if (alreadyAssigned) {

      throw new ConflictError(
        "Permission already assigned to role",
      );

    }


    return this.rolePermRepo.assign(
      roleId,
      permissionId,
    );

  }



  async removePermission(
    roleId: string,
    permissionId: string,
    companyId: string,
  ) {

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


    await this.rolePermRepo.remove(
      roleId,
      permissionId,
    );

  }



  async getByIdWithPermissions(
    id: string,
    companyId: string,
  ) {

    const result =
      await this.roleRepo.findByIdWithPermissions(
        id,
      );


    if (
      !result ||
      result.companyId !== companyId
    ) {

      return null;

    }


    return result;

  }


}
