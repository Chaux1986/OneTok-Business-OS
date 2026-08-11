import { NotFoundError } from "@onetok/shared";
import type { CustomerCreditLimitRepository } from "../repositories/customer-credit-limit.repository.js";
import { CustomerRepository } from "../repositories/customer.repository.js";

export class CustomerCreditLimitService {
  constructor(
    private readonly repo: CustomerCreditLimitRepository,
    private readonly customerRepo: CustomerRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async update(customerId: string, creditLimit: string, companyId: string) {
    const customer = await this.customerRepo.findById(customerId);
    if (!customer || customer.companyId !== companyId) throw new NotFoundError("Customer not found");
    return this.repo.updateCreditLimit(customerId, creditLimit);
  }
}
