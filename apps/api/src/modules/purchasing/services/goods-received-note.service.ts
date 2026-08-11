import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { GoodsReceivedNoteRepository } from "../repositories/goods-received-note.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { PurchaseOrderRepository } from "../repositories/purchase-order.repository.js";
import type { UserRepository } from "../../auth/repositories/user.repository.js";
import type { CreateGoodsReceivedNoteDtoType } from "../dto/goods-received-note.dto.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["completed"],
};

export class GoodsReceivedNoteService {
  constructor(
    private readonly repo: GoodsReceivedNoteRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly purchaseOrderRepo: PurchaseOrderRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async list(companyId: string, purchaseOrderId?: string) {
    if (purchaseOrderId) return this.repo.findByPurchaseOrderId(purchaseOrderId, companyId);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const grn = await this.repo.findById(id);
    if (!grn || grn.companyId !== companyId) throw new NotFoundError("Goods received note not found");
    const lines = await this.repo.findLinesByGrnId(id);
    return { ...grn, lines };
  }

  async create(data: CreateGoodsReceivedNoteDtoType & { companyId: string; createdBy: string }) {
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
    if (data.purchaseOrderId) {
      const order = await this.purchaseOrderRepo.findById(data.purchaseOrderId);
      if (!order || order.companyId !== data.companyId) throw new NotFoundError("Purchase order not found");
      if (order.supplierId !== data.supplierId) throw new BadRequestError("Purchase order does not belong to the supplier");
    }
    if (data.receivedBy) {
      const user = await this.userRepo.findById(data.receivedBy);
      if (!user || user.companyId !== data.companyId) throw new NotFoundError("User not found");
    }
    const number = await this.repo.getNextNumber(data.companyId);
    const grn = await this.repo.create({
      companyId: data.companyId,
      number,
      purchaseOrderId: data.purchaseOrderId || null,
      supplierId: data.supplierId,
      receivedDate: data.receivedDate,
      deliveryNoteNumber: data.deliveryNoteNumber || null,
      receivedBy: data.receivedBy || null,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });

    const lineInserts = data.lines.map((line) => ({
      description: line.description,
      quantityOrdered: line.quantityOrdered,
      quantityReceived: line.quantityReceived,
      quantityAccepted: line.quantityAccepted,
      quantityRejected: line.quantityRejected,
      rejectionReason: line.rejectionReason || null,
    }));

    await this.repo.createLines(lineInserts.map((l) => ({ ...l, grnId: grn.id })));
    return this.getById(grn.id, data.companyId);
  }

  async updateStatus(id: string, status: string, companyId: string) {
    const grn = await this.repo.findById(id);
    if (!grn || grn.companyId !== companyId) throw new NotFoundError("Goods received note not found");
    const allowed = ALLOWED_TRANSITIONS[grn.status];
    if (!allowed || !allowed.includes(status)) throw new BadRequestError(`Cannot transition goods received note from ${grn.status} to ${status}`);
    const updated = await this.repo.updateStatusIf(id, grn.status, status);
    if (!updated) throw new BadRequestError(`Cannot transition goods received note from ${grn.status} to ${status}`);
    return this.getById(id, companyId);
  }

  async delete(id: string, companyId: string) {
    const grn = await this.repo.findById(id);
    if (!grn || grn.companyId !== companyId) throw new NotFoundError("Goods received note not found");
    if (grn.status !== "draft") throw new BadRequestError("Only draft goods received notes can be deleted");
    await this.repo.delete(id);
  }
}
