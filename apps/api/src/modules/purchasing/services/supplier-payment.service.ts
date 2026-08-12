import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { SupplierPaymentRepository } from "../repositories/supplier-payment.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { BillRepository } from "../repositories/bill.repository.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import { z } from "zod";
import { CreateSupplierPaymentDto } from "../dto/bill.dto.js";
import { isPositive } from "../../accounting/money.js";
type CreateSupplierPaymentDtoType = z.infer<typeof CreateSupplierPaymentDto>;

const CASH_ACCOUNT_CODE = "1000";
const AP_ACCOUNT_CODE = "2000";

export class SupplierPaymentService {
  constructor(
    private readonly repo: SupplierPaymentRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly billRepo: BillRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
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
    const amount = String(data.amount);

    const accountRepo = this.accountRepo;
    const postingEngine = this.postingEngine;

    if (!accountRepo || !postingEngine) {
      const payment = await this.repo.create({
        companyId: data.companyId,
        supplierId: data.supplierId,
        billId: data.billId || null,
        number,
        date: data.date,
        amount,
        paymentMethod: data.paymentMethod,
        reference: data.reference || null,
        notes: data.notes || null,
        createdBy: data.createdBy,
      });
      if (data.billId) {
        await this.billRepo.applyPayment(data.billId, data.companyId, amount);
      }
      return payment;
    }

    const created = await this.repo.withTransaction(async (tx) => {
      const payment = await this.repo.create({
        companyId: data.companyId,
        supplierId: data.supplierId,
        billId: data.billId || null,
        number,
        date: data.date,
        amount,
        paymentMethod: data.paymentMethod,
        reference: data.reference || null,
        notes: data.notes || null,
        createdBy: data.createdBy,
      }, tx);

      if (data.billId) {
        await this.billRepo.applyPayment(data.billId, data.companyId, amount, tx);
      }

      const apAccount = await accountRepo.findByCodeAndCompany(AP_ACCOUNT_CODE, data.companyId, tx);
      const cashAccount = await accountRepo.findByCodeAndCompany(CASH_ACCOUNT_CODE, data.companyId, tx);

      if (!apAccount) {
        throw new NotFoundError(`Accounts Payable account (${AP_ACCOUNT_CODE}) not found. Create it in the chart of accounts before recording supplier payments.`);
      }
      if (!cashAccount) {
        throw new NotFoundError(`Cash account (${CASH_ACCOUNT_CODE}) not found. Create it in the chart of accounts before recording supplier payments.`);
      }

      const entry = await postingEngine.createAndPost({
        companyId: data.companyId,
        userId: data.createdBy,
        date: data.date,
        type: "supplier_payment",
        description: `Supplier payment ${number}`,
        reference: number,
        lines: [
          { accountId: apAccount.id, debit: amount, credit: "0", description: "Accounts Payable" },
          { accountId: cashAccount.id, debit: "0", credit: amount, description: "Cash / Bank" },
        ],
      }, tx);

      const updated = await this.repo.update(payment.id, { journalEntryId: entry.id }, tx);

      return updated ?? payment;
    });

    return created;
  }
}
