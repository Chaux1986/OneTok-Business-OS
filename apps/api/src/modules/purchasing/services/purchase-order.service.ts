import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { PurchaseOrderRepository } from "../repositories/purchase-order.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { ProductRepository } from "../../inventory/repositories/product.repository.js";
import type { CreatePurchaseOrderDtoType } from "../dto/purchase.dto.js";
import { addDecimal, divDecimal, mulDecimal } from "../../accounting/money.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["cancelled"],
};

export class PurchaseOrderService {
  constructor(
    private readonly repo: PurchaseOrderRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly productRepo: ProductRepository,
  ) {}

  async list(companyId: string, supplierId?: string) {
    if (supplierId) return this.repo.findBySupplierId(supplierId, companyId);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const order = await this.repo.findById(id);
    if (!order || order.companyId !== companyId) throw new NotFoundError("Purchase order not found");
    const lines = await this.repo.findLinesByOrderId(id);
    return { ...order, lines };
  }

  async create(data: CreatePurchaseOrderDtoType & { companyId: string; createdBy: string }) {
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
    for (const line of data.lines) {
      const product = await this.productRepo.findById(line.productId);
      if (!product || product.companyId !== data.companyId) throw new NotFoundError("Product not found");
    }
    const number = await this.repo.getNextNumber(data.companyId);

    let subtotal = "0";
    let taxAmount = "0";
    const lineInserts = data.lines.map((line) => {
      const lineTotal = mulDecimal(line.unitPrice, String(line.quantity));
      const lineTax = mulDecimal(lineTotal, divDecimal(line.taxRate, "100"));
      subtotal = addDecimal(subtotal, lineTotal);
      taxAmount = addDecimal(taxAmount, lineTax);
      return {
        productId: line.productId,
        description: line.description || null,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        taxRate: line.taxRate,
        taxAmount: lineTax,
        total: addDecimal(lineTotal, lineTax),
      };
    });

    const order = await this.repo.create({
      companyId: data.companyId,
      supplierId: data.supplierId,
      number,
      date: data.date,
      status: "draft",
      subtotal,
      taxAmount,
      total: addDecimal(subtotal, taxAmount),
      currency: data.currency || "PGK",
      description: data.description || null,
      reference: data.reference || null,
      createdBy: data.createdBy,
    });

    await this.repo.createLines(lineInserts.map((l) => ({ ...l, purchaseOrderId: order.id })));
    return this.getById(order.id, data.companyId);
  }

  async updateStatus(id: string, status: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Purchase order not found");
    const allowed = ALLOWED_TRANSITIONS[existing.status];
    if (!allowed || !allowed.includes(status)) throw new BadRequestError(`Cannot transition purchase order from ${existing.status} to ${status}`);
    const updated = await this.repo.updateStatusIf(id, existing.status, status);
    if (!updated) throw new BadRequestError(`Cannot transition purchase order from ${existing.status} to ${status}`);
    return this.getById(id, companyId);
  }
}
