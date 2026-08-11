import {
  ConflictError,
  NotFoundError,
} from "@onetok/shared";

import type {
  PermissionRepository,
} from "../repositories/permission.repository.js";


export class PermissionService {


  constructor(

    private readonly permRepo:
      PermissionRepository,

  ) {}



  async list() {

    return this.permRepo.findAll();

  }



  async getById(
    id: string,
  ) {

    const permission =
      await this.permRepo.findById(
        id,
      );


    if (!permission) {

      throw new NotFoundError(
        "Permission not found",
      );

    }


    return permission;

  }



  async create(
    name: string,
    description: string | null,
  ) {

    const existing =
      await this.permRepo.findByName(
        name,
      );


    if (existing) {

      throw new ConflictError(
        "Permission name already exists",
      );

    }


    return this.permRepo.create({
      name,
      description,
    });

  }



  async delete(
    id: string,
  ) {

    const existing =
      await this.permRepo.findById(
        id,
      );


    if (!existing) {

      throw new NotFoundError(
        "Permission not found",
      );

    }


    await this.permRepo.delete(
      id,
    );

  }


}
