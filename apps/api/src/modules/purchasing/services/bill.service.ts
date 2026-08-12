import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { BillRepository } from "../repositories/bill.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { CreateBillDtoType } from "../dto/bill.dto.js";
import { addDecimal, divDecimal, mulDecimal, subDecimal, isZeroDecimal, gtDecimal } from "../../accounting/money.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { JournalEntryRepository } from "../../accounting/repositories/journal-entry.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";


const AP_ACCOUNT_CODE = "2000";
const PURCHASES_ACCOUNT_CODE = "5100";
const GST_PAID_ACCOUNT_CODE = "1200";


export class BillService {
  constructor(
    private readonly repo: BillRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly postingEngine?: PostingEngineService,
    private readonly journalEntryRepo?: JournalEntryRepository,
  ) {}

  async list(companyId: string, options?: { status?: string }) {
    return this.repo.findByCompanyId(companyId, options);
  }

  async listBySupplier(supplierId: string, companyId: string) {
    return this.repo.findBySupplierId(supplierId, companyId);
  }

  async getById(id: string, companyId: string) {
    const bill = await this.repo.findById(id);
    if (!bill || bill.companyId !== companyId) throw new NotFoundError("Bill not found");
    const lines = await this.repo.findLinesByBillId(id);
    return { ...bill, lines };
  }

  async create(data: CreateBillDtoType & { companyId: string; userId: string }) {
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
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

    const bill = await this.repo.create({
      companyId: data.companyId,
      supplierId: data.supplierId,
      number,
      supplierReference: data.supplierReference || null,
      date: data.date,
      dueDate: data.dueDate,
      status: "draft",
      subtotal,
      taxAmount,
      total,
      currency: data.currency || "PGK",
      description: data.description || null,
      createdBy: data.userId,
    });

    await this.repo.createLines(lineData.map((l) => ({ ...l, billId: bill.id })));
    return this.getById(bill.id, data.companyId);
  }

  async post(id: string, companyId: string, userId: string) {
    const bill = await this.repo.findById(id);
    if (!bill || bill.companyId !== companyId) throw new NotFoundError("Bill not found");

    const accountRepo = this.accountRepo;
    const postingEngine = this.postingEngine;

    if (!accountRepo || !postingEngine) {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted");
      if (!updated) throw new BadRequestError("Only draft bills can be posted");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const updated = await this.repo.updateStatusIf(id, "draft", "posted", tx);
      if (!updated) throw new BadRequestError("Only draft bills can be posted");

      const apAccount = await accountRepo.findByCodeAndCompany(AP_ACCOUNT_CODE, companyId, tx);
      const purchasesAccount = await accountRepo.findByCodeAndCompany(PURCHASES_ACCOUNT_CODE, companyId, tx);
      const taxAccount = await accountRepo.findByCodeAndCompany(GST_PAID_ACCOUNT_CODE, companyId, tx);

      if (!apAccount) {
        throw new NotFoundError(`Accounts Payable account (${AP_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting bills.`);
      }
      if (!purchasesAccount) {
        throw new NotFoundError(`Purchases account (${PURCHASES_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting bills.`);
      }

      const lines: { accountId: string; debit: string; credit: string; description?: string }[] = [
        { accountId: purchasesAccount.id, debit: String(bill.subtotal), credit: "0", description: "Purchases" },
        { accountId: apAccount.id, debit: "0", credit: String(bill.total), description: "Accounts Payable" },
      ];

      const tax = String(bill.taxAmount);
      if (!isZeroDecimal(tax)) {
        if (!taxAccount) {
          throw new NotFoundError(`GST Paid account (${GST_PAID_ACCOUNT_CODE}) not found. Create it in the chart of accounts before posting bills.`);
        }
        lines.push({ accountId: taxAccount.id, debit: tax, credit: "0", description: "GST Paid" });
      }

      const entry = await postingEngine.createAndPost({
        companyId,
        userId,
        date: String(bill.date),
        type: "purchases",
        description: `Supplier bill ${bill.number}`,
        reference: bill.number,
        lines,
      }, tx);

      await this.repo.update(id, { journalEntryId: entry.id }, tx);
    });

    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string, userId: string, reason?: string) {
    const bill = await this.repo.findById(id);
    if (!bill || bill.companyId !== companyId) throw new NotFoundError("Bill not found");

    const postingEngine = this.postingEngine;
    const journalEntryRepo = this.journalEntryRepo;

    if (!postingEngine || !journalEntryRepo) {
      const updated = await this.repo.updateStatusIf(id, "draft", "voided");
      if (!updated) throw new BadRequestError("Only draft bills can be voided");
      return this.getById(id, companyId);
    }

    await this.repo.withTransaction(async (tx) => {
      const current = await this.repo.findById(id, tx);
      if (!current || current.companyId !== companyId) throw new NotFoundError("Bill not found");
      if (current.status === "voided") throw new BadRequestError("Bill is already voided");

      if (gtDecimal(current.amountPaid, "0")) {
        throw new BadRequestError("Cannot void a bill that has payments applied. Void the related supplier payments first.");
      }

      if (current.status === "draft") {
        const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
        if (!updated) throw new BadRequestError("Bill is already voided");
        return;
      }

      if (!current.journalEntryId) {
        throw new BadRequestError("Cannot void a posted bill that has no journal entry");
      }

      const original = await journalEntryRepo.findById(current.journalEntryId, tx);
      if (!original) throw new NotFoundError("Original journal entry not found");
      if (original.status !== "posted") throw new BadRequestError("Cannot void: original journal entry is not posted");

      const lines = await journalEntryRepo.findLinesByEntryId(original.id, tx);
      await postingEngine.createAndPost({
        companyId,
        userId,
        date: new Date().toISOString().slice(0, 10),
        type: "purchases_void",
        description: `Void of bill ${current.number} — reverses journal entry ${original.number}`,
        reference: current.number,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          debit: String(l.credit),
          credit: String(l.debit),
          description: l.description ?? undefined,
        })),
      }, tx);

      const updated = await this.repo.markVoided(id, { voidedBy: userId, voidReason: reason ?? null }, tx);
      if (!updated) throw new BadRequestError("Bill is already voided");
    });

    return this.getById(id, companyId);
  }
}
