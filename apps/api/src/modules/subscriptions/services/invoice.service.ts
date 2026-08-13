import { NotFoundError } from "@onetok/shared";
import type { BillingInvoiceRepository } from "../repositories/invoice.repository.js";
import type { CreateBillingInvoiceDtoType } from "../dto/invoice.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class BillingInvoiceService {
  constructor(private readonly repo: BillingInvoiceRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listBySubscription(subscriptionId: string, companyId: string) {
    return this.repo.findBySubscriptionIdInCompany(subscriptionId, companyId);
  }

  async getById(id: string, companyId: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Billing invoice not found");
    return invoice;
  }

  async create(data: CreateBillingInvoiceDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      subscriptionId: data.subscriptionId || null,
      number: data.number || null,
      amount: data.amount || "0",
      status: data.status || "pending",
      dueDate: data.dueDate || null,
      issuedDate: data.issuedDate || null,
      paidAt: data.paidAt ? new Date(data.paidAt) : null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Billing invoice not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["subscriptionId", "number"], dropEmpty: ["amount", "dueDate", "issuedDate", "paidAt"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Billing invoice not found");
    return this.repo.delete(id);
  }
}
