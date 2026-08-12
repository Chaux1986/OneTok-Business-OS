import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { CreditNoteRepository } from "../repositories/credit-note.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateCreditNoteDtoType, UpdateCreditNoteDtoType } from "../dto/credit-note.dto.js";
import { addDecimal, divDecimal, mulDecimal, isZeroDecimal } from "../../accounting/money.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";

const AR_ACCOUNT_CODE = "1100";
const SALES_REVENUE_ACCOUNT_CODE = "4000";
const GST_COLLECTED_ACCOUNT_CODE = "2210";

export class CreditNoteService {
  constructor(
    private readonly repo: CreditNoteRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Credit note not found");
    const lines = await this.repo.findLinesByCreditNoteId(id);
    return { ...note, lines };
  }

  async create(data: CreateCreditNoteDtoType & { companyId: string; userId: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    const number = await this.repo.getNextNumber(data.companyId);

    let subtotal = "0";
    let taxAmount = "0";

    const lineData = data.lines.map((line) => {
      const quantity = line.quantity || "1";
      const unitPrice = line.unitPrice || "0";
      const taxRate = line.taxRate || "10";

      const lineSubtotal = mulDecimal(quantity, unitPrice);
      const lineTax = mulDecimal(lineSubtotal, divDecimal(taxRate, "100"));
      const lineTotal = addDecimal(lineSubtotal, lineTax);

      subtotal = addDecimal(subtotal, lineSubtotal);
      taxAmount = addDecimal(taxAmount, lineTax);

      return {
        description: line.description,
        quantity,
        unitPrice,
        taxRate,
        total: lineTotal,
      };
    });

    const total = addDecimal(subtotal, taxAmount);

    const note = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      invoiceId: data.invoiceId || null,
      number,
      date: data.date,
      reason: data.reason || null,
      status: "draft",
      subtotal,
      taxAmount,
      total,
      createdBy: data.userId,
    });

    for (const line of lineData) {
      await this.repo.createLine({ ...line, creditNoteId: note.id });
    }

    return this.getById(note.id, data.companyId);
  }

  async update(id: string, data: UpdateCreditNoteDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Credit note not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft credit notes can be updated");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reason"], dropEmpty: ["date"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Credit note not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft credit notes can be deleted");
    await this.repo.delete(id);
  }

  async post(id: string, companyId: string, userId: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Credit note not found");

    const accountRepo = this.accountRepo;
    const postingEngine = this.postingEngine;

    if (!accountRepo || !postingEngine) {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted");
      if (!updated) throw new BadRequestError("Only draft credit notes can be posted");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted", tx);
      if (!updated) throw new BadRequestError("Only draft credit notes can be posted");

      const arAccount = await accountRepo.findByCodeAndCompany(AR_ACCOUNT_CODE, companyId, tx);
      const revenueAccount = await accountRepo.findByCodeAndCompany(SALES_REVENUE_ACCOUNT_CODE, companyId, tx);
      const taxAccount = await accountRepo.findByCodeAndCompany(GST_COLLECTED_ACCOUNT_CODE, companyId, tx);

      if (!arAccount) {
        throw new NotFoundError(`Accounts Receivable account (${AR_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting credit notes.`);
      }
      if (!revenueAccount) {
        throw new NotFoundError(`Sales Revenue account (${SALES_REVENUE_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting credit notes.`);
      }

      const lines: { accountId: string; debit: string; credit: string; description?: string }[] = [
        { accountId: revenueAccount.id, debit: String(note.subtotal), credit: "0", description: "Sales Revenue" },
        { accountId: arAccount.id, debit: "0", credit: String(note.total), description: "Accounts Receivable" },
      ];

      const tax = String(note.taxAmount);
      if (!isZeroDecimal(tax)) {
        if (!taxAccount) {
          throw new NotFoundError(`GST Collected account (${GST_COLLECTED_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting credit notes.`);
        }
        lines.push({ accountId: taxAccount.id, debit: tax, credit: "0", description: "GST Collected" });
      }

      const entry = await postingEngine.createAndPost({
        companyId,
        userId,
        date: String(note.date),
        type: "credit_note",
        description: `Credit note ${note.number}`,
        reference: note.number,
        lines,
      }, tx);

      await this.repo.update(id, { journalEntryId: entry.id }, tx);
    });

    return this.getById(id, companyId);
  }
}
