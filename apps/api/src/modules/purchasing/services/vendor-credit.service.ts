import {
  NotFoundError,
} from "@onetok/shared";

import type { VendorCreditRepository } from "../repositories/vendor-credit.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import type { BillRepository } from "../repositories/bill.repository.js";
import type { CreateVendorCreditDtoType, UpdateVendorCreditDtoType } from "../dto/vendor-credit.dto.js";
import { addDecimal, divDecimal, mulDecimal } from "../../accounting/money.js";

export class VendorCreditService {
  constructor(
    private readonly repo: VendorCreditRepository,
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
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reason"], dropEmpty: ["date"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Vendor credit not found");
    await this.repo.delete(id);
  }
}
