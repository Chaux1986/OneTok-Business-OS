import {
  ConflictError,
  NotFoundError,
} from "@onetok/shared";

import type {
  BranchRepository,
} from "../repositories/branch.repository.js";


export class BranchService {


  constructor(

    private readonly branchRepo:
      BranchRepository,

  ) {}



  async list(
    companyId: string,
  ) {

    return this.branchRepo.findByCompanyId(
      companyId,
    );

  }



  async getById(
    id: string,
    companyId: string,
  ) {

    const branch =
      await this.branchRepo.findById(
        id,
      );


    if (
      !branch ||
      branch.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Branch not found",
      );

    }


    return branch;

  }



  async create(
    data: {
      name: string;
      code: string;
      companyId: string;
      address?: string | null;
      phone?: string | null;
      email?: string | null;
      isHeadOffice?: boolean;
    },
  ) {

    const existing =
      await this.branchRepo.findByCodeAndCompany(
        data.code,
        data.companyId,
      );


    if (existing) {

      throw new ConflictError(
        "Branch code already exists",
      );

    }


    return this.branchRepo.create({
      name: data.name,
      code: data.code,
      companyId: data.companyId,
      address: data.address || null,
      phone: data.phone || null,
      email: data.email || null,
      isHeadOffice: data.isHeadOffice ?? false,
    });

  }



  async update(
    id: string,
    data: {
      name?: string;
      code?: string;
      address?: string | null;
      phone?: string | null;
      email?: string | null;
      isHeadOffice?: boolean;
      isActive?: boolean;
    },
    companyId: string,
  ) {

    const existing =
      await this.branchRepo.findById(
        id,
      );


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Branch not found",
      );

    }


    if (data.code) {

      const duplicate =
        await this.branchRepo.findByCodeAndCompany(
          data.code,
          companyId,
        );


      if (
        duplicate &&
        duplicate.id !== id
      ) {

        throw new ConflictError(
          "Branch code already exists",
        );

      }

    }


    return this.branchRepo.update(
      id,
      data,
    );

  }



  async delete(
    id: string,
    companyId: string,
  ) {

    const existing =
      await this.branchRepo.findById(
        id,
      );


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Branch not found",
      );

    }


    if (existing.isHeadOffice) {

      throw new ConflictError(
        "Cannot delete the head office branch",
      );

    }


    await this.branchRepo.delete(
      id,
    );

  }


}
