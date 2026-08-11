import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { SalesOrderRepository } from "../repositories/sales-order.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { ProductRepository } from "../../inventory/repositories/product.repository.js";
import type { CreateSalesOrderDtoType } from "../dto/sales.dto.js";
import { addDecimal, divDecimal, mulDecimal } from "../../accounting/money.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["cancelled"],
};

export class SalesOrderService {
  constructor(
    private readonly repo: SalesOrderRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly productRepo: ProductRepository,
  ) {}

  async list(companyId: string, customerId?: string) {
    if (customerId) return this.repo.findByCustomerId(customerId, companyId);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const order = await this.repo.findById(id);
    if (!order || order.companyId !== companyId) throw new NotFoundError("Sales order not found");
    const lines = await this.repo.findLinesByOrderId(id);
    return { ...order, lines };
  }

  async create(data: CreateSalesOrderDtoType & { companyId: string; createdBy: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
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
      customerId: data.customerId,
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

    await this.repo.createLines(lineInserts.map((l) => ({ ...l, salesOrderId: order.id })));
    return this.getById(order.id, data.companyId);
  }

  async updateStatus(id: string, status: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Sales order not found");
    const allowed = ALLOWED_TRANSITIONS[existing.status];
    if (!allowed || !allowed.includes(status)) throw new BadRequestError(`Cannot transition sales order from ${existing.status} to ${status}`);
    const updated = await this.repo.updateStatusIf(id, existing.status, status);
    if (!updated) throw new BadRequestError(`Cannot transition sales order from ${existing.status} to ${status}`);
    return this.getById(id, companyId);
  }
}
