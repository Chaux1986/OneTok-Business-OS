import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { CollectionRepository } from "../repositories/collection.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { InvoiceRepository } from "../repositories/invoice.repository.js";
import type { UserRepository } from "../../auth/repositories/user.repository.js";
import type { CreateCollectionDtoType, UpdateCollectionDtoType } from "../dto/collection.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CollectionService {
  constructor(
    private readonly repo: CollectionRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async list(companyId: string, status?: string) {
    if (status) return this.repo.findByStatus(companyId, status);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const collection = await this.repo.findById(id);
    if (!collection || collection.companyId !== companyId) throw new NotFoundError("Collection not found");
    return collection;
  }

  async create(data: CreateCollectionDtoType & { companyId: string; userId?: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    if (data.invoiceId) {
      const invoice = await this.invoiceRepo.findById(data.invoiceId);
      if (!invoice || invoice.companyId !== data.companyId) throw new NotFoundError("Invoice not found");
    }
    if (data.assignedTo) {
      const assignee = await this.userRepo.findById(data.assignedTo);
      if (!assignee || assignee.companyId !== data.companyId) throw new NotFoundError("Assigned user not found");
    }
    return this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      invoiceId: data.invoiceId || null,
      assignedTo: data.assignedTo || null,
      contactMethod: data.contactMethod || null,
      notes: data.notes || null,
      followUpDate: data.followUpDate || null,
      status: "open",
      createdBy: data.userId || null,
    });
  }

  async update(id: string, data: UpdateCollectionDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Collection not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["notes", "contactMethod"], dropEmpty: ["followUpDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Collection not found");
    await this.repo.delete(id);
  }

  async markCompleted(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Collection not found");
    if (existing.status === "completed") throw new BadRequestError("Collection is already completed");
    return this.repo.update(id, {
      status: "completed",
      completedAt: new Date(),
    });
  }
}
