import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { InvoiceRepository } from "../repositories/invoice.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateInvoiceDtoType } from "../dto/invoice.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { addDecimal, divDecimal, mulDecimal, subDecimal, isZeroDecimal, gtDecimal } from "../../accounting/money.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { JournalEntryRepository } from "../../accounting/repositories/journal-entry.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";


const AR_ACCOUNT_CODE = "1100";
const SALES_REVENUE_ACCOUNT_CODE = "4000";
const GST_COLLECTED_ACCOUNT_CODE = "2210";


export class InvoiceService {
  constructor(
    private readonly repo: InvoiceRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
    private readonly journalEntryRepo?: JournalEntryRepository,
  ) {}

  async list(companyId: string, pagination?: PaginationQuery) {
    const [data, total] = await Promise.all([
      this.repo.findByCompanyId(companyId, pagination),
      this.repo.countByCompanyId(companyId, pagination),
    ]);
    const { page = 1, limit = 25 } = pagination ?? {};
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Invoice not found");
    const lines = await this.repo.findLinesByInvoiceId(id);
    return { ...invoice, lines };
  }

  async create(data: CreateInvoiceDtoType & { companyId: string; userId: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    const number = await this.repo.getNextNumber(data.companyId);

    let subtotal = "0";
    let taxAmount = "0";

    const lineData = data.lines.map((line) => {
      const quantity = line.quantity || "1";
      const unitPrice = line.unitPrice || "0";
      const discount = line.discount || "0";
      const taxRate = line.taxRate || "10";

      const lineSubtotal = subDecimal(mulDecimal(quantity, unitPrice), discount);
      const lineTax = mulDecimal(lineSubtotal, divDecimal(taxRate, "100"));
      const lineTotal = addDecimal(lineSubtotal, lineTax);

      subtotal = addDecimal(subtotal, lineSubtotal);
      taxAmount = addDecimal(taxAmount, lineTax);

      return {
        description: line.description,
        quantity,
        unitPrice,
        discount,
        taxRate,
        subtotal: lineSubtotal,
        taxAmount: lineTax,
        total: lineTotal,
      };
    });

    const total = addDecimal(subtotal, taxAmount);

    const invoice = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      number,
      date: data.date,
      dueDate: data.dueDate,
      status: "draft",
      subtotal,
      taxAmount,
      total,
      currency: data.currency || "PGK",
      description: data.description || null,
      reference: data.reference || null,
      createdBy: data.userId,
    });

    await this.repo.createLines(
      lineData.map((l) => ({ ...l, invoiceId: invoice.id })),
    );

    return this.getById(invoice.id, data.companyId);
  }

  async post(id: string, companyId: string, userId: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Invoice not found");

    const accountRepo = this.accountRepo;
    const postingEngine = this.postingEngine;

    if (!accountRepo || !postingEngine) {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted");
      if (!updated) throw new BadRequestError("Only draft invoices can be posted");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted", tx);
      if (!updated) throw new BadRequestError("Only draft invoices can be posted");

      const arAccount = await accountRepo.findByCodeAndCompany(AR_ACCOUNT_CODE, companyId, tx);
      const revenueAccount = await accountRepo.findByCodeAndCompany(SALES_REVENUE_ACCOUNT_CODE, companyId, tx);
      const taxAccount = await accountRepo.findByCodeAndCompany(GST_COLLECTED_ACCOUNT_CODE, companyId, tx);

      if (!arAccount) {
        throw new NotFoundError(`Accounts Receivable account (${AR_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting invoices.`);
      }
      if (!revenueAccount) {
        throw new NotFoundError(`Sales Revenue account (${SALES_REVENUE_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting invoices.`);
      }

      const lines: { accountId: string; debit: string; credit: string; description?: string }[] = [
        { accountId: arAccount.id, debit: String(invoice.total), credit: "0", description: "Accounts Receivable" },
        { accountId: revenueAccount.id, debit: "0", credit: String(invoice.subtotal), description: "Sales Revenue" },
      ];

      const tax = String(invoice.taxAmount);
      if (!isZeroDecimal(tax)) {
        if (!taxAccount) {
          throw new NotFoundError(`GST Collected account (${GST_COLLECTED_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting invoices.`);
        }
        lines.push({ accountId: taxAccount.id, debit: "0", credit: tax, description: "GST Collected" });
      }

      const entry = await postingEngine.createAndPost({
        companyId,
        userId,
        date: String(invoice.date),
        type: "sales",
        description: `Sales invoice ${invoice.number}`,
        reference: invoice.number,
        lines,
      }, tx);

      await this.repo.update(id, { journalEntryId: entry.id }, tx);
    });

    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string, userId: string, reason?: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Invoice not found");

    const postingEngine = this.postingEngine;
    const journalEntryRepo = this.journalEntryRepo;

    if (!postingEngine || !journalEntryRepo) {
      const updated = await this.repo.updateStatusIf(id, "draft", "voided");
      if (!updated) throw new BadRequestError("Only draft invoices can be voided");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const current = await this.repo.findById(id, tx);
      if (!current || current.companyId !== companyId) throw new NotFoundError("Invoice not found");
      if (current.status === "voided") throw new BadRequestError("Invoice is already voided");

      if (gtDecimal(current.amountPaid, "0")) {
        throw new BadRequestError("Cannot void an invoice that has payments applied. Void the related receipts first.");
      }

      if (current.status === "draft") {
        const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
        if (!updated) throw new BadRequestError("Invoice is already voided");
        return;
      }

      if (!current.journalEntryId) {
        throw new BadRequestError("Cannot void a posted invoice that has no journal entry");
      }

      const original = await journalEntryRepo.findById(current.journalEntryId, tx);
      if (!original) throw new NotFoundError("Original journal entry not found");
      if (original.status !== "posted") throw new BadRequestError("Cannot void: original journal entry is not posted");

      const lines = await journalEntryRepo.findLinesByEntryId(original.id, tx);
      await postingEngine.createAndPost({
        companyId,
        userId,
        date: new Date().toISOString().slice(0, 10),
        type: "sales_void",
        description: `Void of invoice ${current.number} — reverses journal entry ${original.number}`,
        reference: current.number,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          debit: String(l.credit),
          credit: String(l.debit),
          description: l.description ?? undefined,
        })),
      }, tx);

      const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
      if (!updated) throw new BadRequestError("Invoice is already voided");
    });

    return this.getById(id, companyId);
  }
}
