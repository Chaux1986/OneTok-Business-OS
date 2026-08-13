import { NotFoundError } from "@onetok/shared";
import type { PaymentRepository } from "../repositories/payment.repository.js";
import type { CreatePaymentDtoType } from "../dto/payment.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class PaymentService {
  constructor(private readonly repo: PaymentRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByInvoice(invoiceId: string, companyId: string) {
    return this.repo.findByInvoiceIdInCompany(invoiceId, companyId);
  }

  async getById(id: string, companyId: string) {
    const payment = await this.repo.findById(id);
    if (!payment || payment.companyId !== companyId) throw new NotFoundError("Payment not found");
    return payment;
  }

  async create(data: CreatePaymentDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      invoiceId: data.invoiceId || null,
      amount: data.amount || "0",
      method: data.method || null,
      reference: data.reference || null,
      status: data.status || "pending",
      paidAt: data.paidAt ? new Date(data.paidAt) : null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Payment not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["invoiceId", "reference"], dropEmpty: ["amount", "paidAt"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Payment not found");
    return this.repo.delete(id);
  }
}
