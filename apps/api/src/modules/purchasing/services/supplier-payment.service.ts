import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { SupplierPaymentRepository } from "../repositories/supplier-payment.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { BillRepository } from "../repositories/bill.repository.js";
import { z } from "zod";
import { CreateSupplierPaymentDto } from "../dto/bill.dto.js";
import { isPositive } from "../../accounting/money.js";
type CreateSupplierPaymentDtoType = z.infer<typeof CreateSupplierPaymentDto>;

export class SupplierPaymentService {
  constructor(
    private readonly repo: SupplierPaymentRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly billRepo: BillRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listBySupplier(supplierId: string, companyId: string) {
    return this.repo.findBySupplierId(supplierId, companyId);
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Supplier payment not found");
    return item;
  }

  async create(data: CreateSupplierPaymentDtoType & { companyId: string; createdBy: string }) {
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
    if (!isPositive(data.amount)) throw new BadRequestError("Payment amount must be positive");
    if (data.billId) {
      const bill = await this.billRepo.findByIdInCompany(data.billId, data.companyId);
      if (!bill) throw new NotFoundError("Bill not found");
      if (bill.supplierId !== data.supplierId) throw new BadRequestError("Bill does not belong to the payment supplier");
      if (bill.status !== "posted") throw new BadRequestError("Only posted bills can be paid");
    }
    const number = await this.repo.getNextNumber(data.companyId);
    const payment = await this.repo.create({
      companyId: data.companyId,
      supplierId: data.supplierId,
      billId: data.billId || null,
      number,
      date: data.date,
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      reference: data.reference || null,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });
    if (data.billId) {
      await this.billRepo.applyPayment(data.billId, data.companyId, data.amount);
    }
    return payment;
  }
}
