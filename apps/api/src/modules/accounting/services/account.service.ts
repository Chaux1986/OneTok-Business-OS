import {
  ConflictError,
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type {
  AccountRepository,
} from "../repositories/account.repository.js";

import type {
  CreateAccountDtoType,
} from "../dto/account.dto.js";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


export class AccountService {


  constructor(

    private readonly accountRepo:
      AccountRepository,

  ) {}



  async list(
    companyId: string,
    pagination?: PaginationQuery,
  ) {

    const [data, total] =
      await Promise.all([
        this.accountRepo.findByCompanyId(
          companyId,
          pagination,
        ),
        this.accountRepo.countByCompanyId(
          companyId,
        ),
      ]);

    const { page = 1, limit = 25 } =
      pagination ?? {};

    return {
      data,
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

    const account =
      await this.accountRepo.findById(id);


    if (
      !account ||
      account.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Account not found",
      );

    }


    return account;

  }



  async getByType(
    type: string,
    companyId: string,
  ) {

    return this.accountRepo.findByTypeAndCompany(
      type,
      companyId,
    );

  }



  async getChildren(
    parentId: string,
    companyId: string,
  ) {

    return this.accountRepo.findChildren(
      parentId,
      companyId,
    );

  }



  async create(
    data: CreateAccountDtoType & {
      companyId: string;
    },
  ) {

    const existing =
      await this.accountRepo.findByCodeAndCompany(
        data.code,
        data.companyId,
      );


    if (existing) {

      throw new ConflictError(
        "Account code already exists",
      );

    }


    if (data.parentId) {

      const parent =
        await this.accountRepo.findById(
          data.parentId,
        );


      if (
        !parent ||
        parent.companyId !== data.companyId
      ) {

        throw new NotFoundError(
          "Parent account not found",
        );

      }


      if (parent.type !== data.type) {

        throw new BadRequestError(
          "Child account type must match parent type",
        );

      }

    }


    return this.accountRepo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      type: data.type,
      subType: data.subType || null,
      parentId: data.parentId || null,
      description: data.description || null,
      currency: data.currency || "PGK",
    });

  }



  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      subType?: string;
      isActive?: boolean;
      parentId?: string | null;
    },
    companyId: string,
  ) {

    const existing =
      await this.accountRepo.findById(id);


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Account not found",
      );

    }


    if (existing.isSystem) {

      throw new ConflictError(
        "Cannot modify a system account",
      );

    }


    return this.accountRepo.update(id, {
      name: data.name,
      description: data.description,
      subType: data.subType,
      isActive: data.isActive,
      parentId: data.parentId,
    });

  }



  async delete(
    id: string,
    companyId: string,
  ) {

    const existing =
      await this.accountRepo.findById(id);


    if (
      !existing ||
      existing.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Account not found",
      );

    }


    if (existing.isSystem) {

      throw new ConflictError(
        "Cannot delete a system account",
      );

    }


    const children =
      await this.accountRepo.findChildren(
        id,
        companyId,
      );


    if (children.length > 0) {

      throw new ConflictError(
        "Cannot delete account with child accounts",
      );

    }


    await this.accountRepo.delete(id);

  }


}
