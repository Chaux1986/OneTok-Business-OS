import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { BillRepository } from "../repositories/bill.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { CreateBillDtoType } from "../dto/bill.dto.js";
import { addDecimal, divDecimal, mulDecimal, subDecimal } from "../../accounting/money.js";


export class BillService {
  constructor(
    private readonly repo: BillRepository,
    private readonly supplierRepo: SupplierRepository,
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

  async post(id: string, companyId: string) {
    const bill = await this.repo.findById(id);
    if (!bill || bill.companyId !== companyId) throw new NotFoundError("Bill not found");
    const updated = await this.repo.updateStatusIf(id, "draft", "posted");
    if (!updated) throw new BadRequestError("Only draft bills can be posted");
    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string) {
    const bill = await this.repo.findById(id);
    if (!bill || bill.companyId !== companyId) throw new NotFoundError("Bill not found");
    const updated = await this.repo.updateStatusIf(id, "draft", "voided");
    if (!updated) throw new BadRequestError("Only draft bills can be voided");
    return this.getById(id, companyId);
  }
}
