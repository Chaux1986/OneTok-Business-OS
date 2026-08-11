import {
  NotFoundError,
} from "@onetok/shared";

import type { DeliveryNoteRepository } from "../repositories/delivery-note.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateDeliveryNoteDtoType, UpdateDeliveryNoteDtoType } from "../dto/delivery-note.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DeliveryNoteService {
  constructor(
    private readonly repo: DeliveryNoteRepository,
    private readonly customerRepo: CustomerRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Delivery note not found");
    const lines = await this.repo.findLinesByDeliveryNoteId(id);
    return { ...note, lines };
  }

  async create(data: CreateDeliveryNoteDtoType & { companyId: string; userId: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    const number = await this.repo.getNextNumber(data.companyId);

    const note = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      number,
      date: data.date,
      reference: data.reference || null,
      status: "draft",
      notes: data.notes || null,
      createdBy: data.userId,
    });

    for (const line of data.lines) {
      await this.repo.createLine({
        deliveryNoteId: note.id,
        description: line.description,
        quantity: line.quantity || "1",
        unit: line.unit || null,
        notes: line.notes || null,
      });
    }

    return this.getById(note.id, data.companyId);
  }

  async update(id: string, data: UpdateDeliveryNoteDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Delivery note not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["notes", "reference"], dropEmpty: ["date"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Delivery note not found");
    await this.repo.delete(id);
  }
}
