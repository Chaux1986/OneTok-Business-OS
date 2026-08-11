import { NotFoundError, BadRequestError, ConflictError } from "@onetok/shared";
import type { RfqRepository } from "../repositories/rfq.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { CreateRfqDtoType, CreateRfqResponseDtoType } from "../dto/rfq.dto.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["sent", "cancelled"],
  sent: ["awarded", "cancelled"],
};

export class RfqService {
  constructor(
    private readonly repo: RfqRepository,
    private readonly supplierRepo: SupplierRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const rfq = await this.repo.findById(id);
    if (!rfq || rfq.companyId !== companyId) throw new NotFoundError("RFQ not found");
    const [lines, responses] = await Promise.all([
      this.repo.findLinesByRfqId(id),
      this.repo.findResponsesByRfqId(id),
    ]);
    return { ...rfq, lines, responses };
  }

  async create(data: CreateRfqDtoType & { companyId: string; createdBy: string }) {
    if (data.supplierIds && data.supplierIds.length > 0) {
      for (const supplierId of data.supplierIds) {
        const supplier = await this.supplierRepo.findById(supplierId);
        if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
      }
    }
    const number = await this.repo.getNextNumber(data.companyId);
    const rfq = await this.repo.create({
      companyId: data.companyId,
      number,
      title: data.title,
      description: data.description || null,
      issueDate: data.issueDate,
      closingDate: data.closingDate || null,
      currency: data.currency,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });

    const lineInserts = data.lines.map((line) => ({
      description: line.description,
      quantity: line.quantity,
    }));
    await this.repo.createLines(lineInserts.map((l) => ({ ...l, rfqId: rfq.id })));
    return this.getById(rfq.id, data.companyId);
  }

  async updateStatus(id: string, status: string, companyId: string) {
    const rfq = await this.repo.findById(id);
    if (!rfq || rfq.companyId !== companyId) throw new NotFoundError("RFQ not found");
    const allowed = ALLOWED_TRANSITIONS[rfq.status];
    if (!allowed || !allowed.includes(status)) throw new BadRequestError(`Cannot transition RFQ from ${rfq.status} to ${status}`);
    const updated = await this.repo.updateStatusIf(id, rfq.status, status);
    if (!updated) throw new BadRequestError(`Cannot transition RFQ from ${rfq.status} to ${status}`);
    return this.getById(id, companyId);
  }

  async submitResponse(data: CreateRfqResponseDtoType & { companyId: string }) {
    const rfq = await this.repo.findById(data.rfqId);
    if (!rfq || rfq.companyId !== data.companyId) throw new NotFoundError("RFQ not found");
    if (rfq.status !== "sent") throw new BadRequestError("Only sent RFQs can accept responses");
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
    const alreadyResponded = await this.repo.findResponseByRfqAndSupplier(data.rfqId, data.supplierId);
    if (alreadyResponded) throw new ConflictError("Supplier has already responded to this RFQ");
    return this.repo.createResponse({
      rfqId: data.rfqId,
      supplierId: data.supplierId,
      notes: data.notes || null,
      totalAmount: data.totalAmount,
      currency: data.currency,
    });
  }

  async delete(id: string, companyId: string) {
    const rfq = await this.repo.findById(id);
    if (!rfq || rfq.companyId !== companyId) throw new NotFoundError("RFQ not found");
    if (rfq.status !== "draft") throw new BadRequestError("Only draft RFQs can be deleted");
    await this.repo.delete(id);
  }
}
