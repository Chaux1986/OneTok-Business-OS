import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { VendorCreditRepository } from "../repositories/vendor-credit.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import type { BillRepository } from "../repositories/bill.repository.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { JournalEntryRepository } from "../../accounting/repositories/journal-entry.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import type { CreateVendorCreditDtoType, UpdateVendorCreditDtoType } from "../dto/vendor-credit.dto.js";
import { addDecimal, divDecimal, mulDecimal, isZeroDecimal } from "../../accounting/money.js";

const AP_ACCOUNT_CODE = "2000";
const PURCHASES_ACCOUNT_CODE = "5100";
const GST_PAID_ACCOUNT_CODE = "1200";

export class VendorCreditService {
  constructor(
    private readonly repo: VendorCreditRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly billRepo: BillRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
    private readonly journalEntryRepo?: JournalEntryRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listBySupplier(supplierId: string, companyId: string) {
    return this.repo.findBySupplierId(supplierId, companyId);
  }

  async getById(id: string, companyId: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Vendor credit not found");
    const lines = await this.repo.findLinesByVendorCreditId(id);
    return { ...note, lines };
  }

  async create(data: CreateVendorCreditDtoType & { companyId: string; userId: string }) {
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
    if (data.billId) {
      const bill = await this.billRepo.findByIdInCompany(data.billId, data.companyId);
      if (!bill) throw new NotFoundError("Bill not found");
      if (bill.supplierId !== data.supplierId) throw new NotFoundError("Bill does not belong to the supplier");
      if (bill.status !== "posted") throw new BadRequestError("Only posted bills can have vendor credits applied");
    }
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
      supplierId: data.supplierId,
      billId: data.billId || null,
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
      await this.repo.createLine({ ...line, vendorCreditId: note.id });
    }

    return this.getById(note.id, data.companyId);
  }

  async update(id: string, data: UpdateVendorCreditDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Vendor credit not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft vendor credits can be updated");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reason"], dropEmpty: ["date"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Vendor credit not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft vendor credits can be deleted");
    await this.repo.delete(id);
  }

  async post(id: string, companyId: string, userId: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Vendor credit not found");

    const accountRepo = this.accountRepo;
    const postingEngine = this.postingEngine;

    if (!accountRepo || !postingEngine) {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted");
      if (!updated) throw new BadRequestError("Only draft vendor credits can be posted");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted", tx);
      if (!updated) throw new BadRequestError("Only draft vendor credits can be posted");

      const apAccount = await accountRepo.findByCodeAndCompany(AP_ACCOUNT_CODE, companyId, tx);
      const purchasesAccount = await accountRepo.findByCodeAndCompany(PURCHASES_ACCOUNT_CODE, companyId, tx);
      const taxAccount = await accountRepo.findByCodeAndCompany(GST_PAID_ACCOUNT_CODE, companyId, tx);

      if (!apAccount) {
        throw new NotFoundError(`Accounts Payable account (${AP_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting vendor credits.`);
      }
      if (!purchasesAccount) {
        throw new NotFoundError(`Purchases account (${PURCHASES_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting vendor credits.`);
      }

      const lines: { accountId: string; debit: string; credit: string; description?: string }[] = [
        { accountId: apAccount.id, debit: String(note.total), credit: "0", description: "Accounts Payable" },
        { accountId: purchasesAccount.id, debit: "0", credit: String(note.subtotal), description: "Purchases" },
      ];

      const tax = String(note.taxAmount);
      if (!isZeroDecimal(tax)) {
        if (!taxAccount) {
          throw new NotFoundError(`GST Paid account (${GST_PAID_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting vendor credits.`);
        }
        lines.push({ accountId: taxAccount.id, debit: "0", credit: tax, description: "GST Paid" });
      }

      const entry = await postingEngine.createAndPost({
        companyId,
        userId,
        date: String(note.date),
        type: "vendor_credit",
        description: `Vendor credit ${note.number}`,
        reference: note.number,
        lines,
      }, tx);

      await this.repo.update(id, { journalEntryId: entry.id }, tx);
    });

    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string, userId: string, reason?: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Vendor credit not found");

    const postingEngine = this.postingEngine;
    const journalEntryRepo = this.journalEntryRepo;

    if (!postingEngine || !journalEntryRepo) {
      const updated = await this.repo.updateStatusIf(id, "draft", "voided");
      if (!updated) throw new BadRequestError("Only draft vendor credits can be voided");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const current = await this.repo.findById(id, tx);
      if (!current || current.companyId !== companyId) throw new NotFoundError("Vendor credit not found");
      if (current.status === "voided") throw new BadRequestError("Vendor credit is already voided");

      if (current.status === "draft") {
        const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
        if (!updated) throw new BadRequestError("Vendor credit is already voided");
        return;
      }

      if (!current.journalEntryId) {
        throw new BadRequestError("Cannot void a posted vendor credit that has no journal entry");
      }

      const original = await journalEntryRepo.findById(current.journalEntryId, tx);
      if (!original) throw new NotFoundError("Original journal entry not found");
      if (original.status !== "posted") throw new BadRequestError("Cannot void: original journal entry is not posted");

      const lines = await journalEntryRepo.findLinesByEntryId(original.id, tx);
      await postingEngine.createAndPost({
        companyId,
        userId,
        date: new Date().toISOString().slice(0, 10),
        type: "vendor_credit_void",
        description: `Void of vendor credit ${current.number} — reverses journal entry ${original.number}`,
        reference: current.number,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          debit: String(l.credit),
          credit: String(l.debit),
          description: l.description ?? undefined,
        })),
      }, tx);

      const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
      if (!updated) throw new BadRequestError("Vendor credit is already voided");
    });

    return this.getById(id, companyId);
  }
}
