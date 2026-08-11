import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { ReceiptRepository } from "../repositories/receipt.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { InvoiceRepository } from "../repositories/invoice.repository.js";
import { z } from "zod";
import { CreateReceiptDto } from "../dto/invoice.dto.js";
import { isPositive } from "../../accounting/money.js";
type CreateReceiptDtoType = z.infer<typeof CreateReceiptDto>;

export class ReceiptService {
  constructor(
    private readonly repo: ReceiptRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly invoiceRepo: InvoiceRepository,
  ) {}

  async list(companyId: string, customerId?: string) {
    if (customerId) return this.repo.findByCustomerId(customerId, companyId);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Receipt not found");
    return item;
  }

  async create(data: CreateReceiptDtoType & { companyId: string; createdBy: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    if (!isPositive(data.amount)) throw new BadRequestError("Receipt amount must be positive");
    if (data.invoiceId) {
      const invoice = await this.invoiceRepo.findByIdInCompany(data.invoiceId, data.companyId);
      if (!invoice) throw new NotFoundError("Invoice not found");
      if (invoice.customerId !== data.customerId) throw new BadRequestError("Invoice does not belong to the receipt customer");
    }
    const number = await this.repo.getNextNumber(data.companyId);
    const receipt = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      invoiceId: data.invoiceId || null,
      number,
      date: data.date,
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      reference: data.reference || null,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });
    if (data.invoiceId) {
      await this.invoiceRepo.applyPayment(data.invoiceId, data.companyId, data.amount);
    }
    return receipt;
  }
}
