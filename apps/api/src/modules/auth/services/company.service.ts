import {
  NotFoundError,
} from "@onetok/shared";

import type {
  CompanyRepository,
} from "../repositories/company.repository.js";


export class CompanyService {


  constructor(

    private readonly companyRepo:
      CompanyRepository,

  ) {}



  async getById(
    id: string,
  ) {

    const company =
      await this.companyRepo.findById(
        id,
      );


    if (!company) {

      throw new NotFoundError(
        "Company not found",
      );

    }


    return company;

  }



  async update(
    id: string,
    data: {
      name?: string;
      legalName?: string | null;
      registrationNumber?: string | null;
      taxNumber?: string | null;
      email?: string | null;
      phone?: string | null;
      address?: string | null;
      country?: string;
    },
  ) {

    const existing =
      await this.companyRepo.findById(
        id,
      );


    if (!existing) {

      throw new NotFoundError(
        "Company not found",
      );

    }


    return this.companyRepo.update(
      id,
      data,
    );

  }


}
