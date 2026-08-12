import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { ReceiptRepository } from "../repositories/receipt.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { InvoiceRepository } from "../repositories/invoice.repository.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { JournalEntryRepository } from "../../accounting/repositories/journal-entry.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import { z } from "zod";
import { CreateReceiptDto } from "../dto/invoice.dto.js";
import { isPositive, subDecimal, gtDecimal } from "../../accounting/money.js";
type CreateReceiptDtoType = z.infer<typeof CreateReceiptDto>;

const CASH_ACCOUNT_CODE = "1000";
const AR_ACCOUNT_CODE = "1100";

export class ReceiptService {
  constructor(
    private readonly repo: ReceiptRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
    private readonly journalEntryRepo?: JournalEntryRepository,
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
      if (invoice.status !== "posted" && invoice.status !== "overdue") {
        throw new BadRequestError("Only posted invoices can be paid");
      }
      const remaining = subDecimal(invoice.total, invoice.amountPaid);
      if (gtDecimal(data.amount, remaining)) {
        throw new BadRequestError("Receipt amount exceeds the invoice's outstanding balance");
      }
    }
    const number = await this.repo.getNextNumber(data.companyId);
    const amount = String(data.amount);

    const accountRepo = this.accountRepo;
    const postingEngine = this.postingEngine;

    if (!accountRepo || !postingEngine) {
      const receipt = await this.repo.create({
        companyId: data.companyId,
        customerId: data.customerId,
        invoiceId: data.invoiceId || null,
        number,
        date: data.date,
        amount,
        paymentMethod: data.paymentMethod,
        reference: data.reference || null,
        notes: data.notes || null,
        createdBy: data.createdBy,
      });
      if (data.invoiceId) {
        await this.invoiceRepo.applyPayment(data.invoiceId, data.companyId, amount);
      }
      return receipt;
    }

    const created = await this.repo.withTransaction(async (tx) => {
      const receipt = await this.repo.create({
        companyId: data.companyId,
        customerId: data.customerId,
        invoiceId: data.invoiceId || null,
        number,
        date: data.date,
        amount,
        paymentMethod: data.paymentMethod,
        reference: data.reference || null,
        notes: data.notes || null,
        createdBy: data.createdBy,
      }, tx);

      if (data.invoiceId) {
        await this.invoiceRepo.applyPayment(data.invoiceId, data.companyId, amount, tx);
      }

      const cashAccount = await accountRepo.findByCodeAndCompany(CASH_ACCOUNT_CODE, data.companyId, tx);
      const arAccount = await accountRepo.findByCodeAndCompany(AR_ACCOUNT_CODE, data.companyId, tx);

      if (!cashAccount) {
        throw new NotFoundError(`Cash account (${CASH_ACCOUNT_CODE}) not found. Create it in the chart of accounts before recording receipts.`);
      }
      if (!arAccount) {
        throw new NotFoundError(`Accounts Receivable account (${AR_ACCOUNT_CODE}) not found. Create it in the chart of accounts before recording receipts.`);
      }

      const entry = await postingEngine.createAndPost({
        companyId: data.companyId,
        userId: data.createdBy,
        date: data.date,
        type: "receipt",
        description: `Customer payment receipt ${number}`,
        reference: number,
        lines: [
          { accountId: cashAccount.id, debit: amount, credit: "0", description: "Cash / Bank" },
          { accountId: arAccount.id, debit: "0", credit: amount, description: "Accounts Receivable" },
        ],
      }, tx);

      const updated = await this.repo.update(receipt.id, { journalEntryId: entry.id }, tx);

      return updated ?? receipt;
    });

    return created;
  }

  async void(id: string, companyId: string, userId: string, reason?: string) {
    const receipt = await this.repo.findById(id);
    if (!receipt || receipt.companyId !== companyId) throw new NotFoundError("Receipt not found");

    const postingEngine = this.postingEngine;
    const journalEntryRepo = this.journalEntryRepo;

    if (!postingEngine || !journalEntryRepo) {
      const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null });
      if (!updated) throw new BadRequestError("Receipt is already voided");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const current = await this.repo.findById(id, tx);
      if (!current || current.companyId !== companyId) throw new NotFoundError("Receipt not found");
      if (current.voidedAt) throw new BadRequestError("Receipt is already voided");

      if (!current.journalEntryId) {
        throw new BadRequestError("Cannot void a receipt that has no journal entry");
      }

      const original = await journalEntryRepo.findById(current.journalEntryId, tx);
      if (!original) throw new NotFoundError("Original journal entry not found");
      if (original.status !== "posted") throw new BadRequestError("Cannot void: original journal entry is not posted");

      const lines = await journalEntryRepo.findLinesByEntryId(original.id, tx);
      await postingEngine.createAndPost({
        companyId,
        userId,
        date: new Date().toISOString().slice(0, 10),
        type: "receipt_void",
        description: `Void of receipt ${current.number} — reverses journal entry ${original.number}`,
        reference: current.number,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          debit: String(l.credit),
          credit: String(l.debit),
          description: l.description ?? undefined,
        })),
      }, tx);

      if (current.invoiceId) {
        await this.invoiceRepo.reversePayment(current.invoiceId, companyId, String(current.amount), tx);
      }

      const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
      if (!updated) throw new BadRequestError("Receipt is already voided");
    });

    return this.getById(id, companyId);
  }
}
