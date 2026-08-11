import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { PurchaseRequestRepository } from "../repositories/purchase-request.repository.js";
import type { UserRepository } from "../../auth/repositories/user.repository.js";
import type { CreatePurchaseRequestDtoType } from "../dto/purchase-request.dto.js";
import { addDecimal, mulDecimal } from "../../accounting/money.js";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["approved", "rejected"],
};

export class PurchaseRequestService {
  constructor(
    private readonly repo: PurchaseRequestRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async list(companyId: string, status?: string) {
    if (status) return this.repo.findByStatus(companyId, status);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const pr = await this.repo.findById(id);
    if (!pr || pr.companyId !== companyId) throw new NotFoundError("Purchase request not found");
    const lines = await this.repo.findLinesByRequestId(id);
    return { ...pr, lines };
  }

  async create(data: CreatePurchaseRequestDtoType & { companyId: string; createdBy: string }) {
    const user = await this.userRepo.findById(data.requestedBy);
    if (!user || user.companyId !== data.companyId) throw new NotFoundError("User not found");
    const number = await this.repo.getNextNumber(data.companyId);
    let estimatedTotal = "0";
    const lineInserts = data.lines.map((line) => {
      const quantity = line.quantity || "1";
      const lineTotal = mulDecimal(line.estimatedUnitPrice, quantity);
      estimatedTotal = addDecimal(estimatedTotal, lineTotal);
      return {
        description: line.description,
        quantity,
        estimatedUnitPrice: line.estimatedUnitPrice,
        estimatedTotal: lineTotal,
        notes: line.notes || null,
      };
    });

    const pr = await this.repo.create({
      companyId: data.companyId,
      requestedBy: data.requestedBy,
      number,
      date: data.date,
      requiredDate: data.requiredDate || null,
      priority: data.priority,
      department: data.department || null,
      description: data.description || null,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });

    await this.repo.createLines(lineInserts.map((l) => ({ ...l, purchaseRequestId: pr.id })));
    return this.getById(pr.id, data.companyId);
  }

  async updateStatus(id: string, status: string, companyId: string, actorId?: string) {
    const pr = await this.repo.findById(id);
    if (!pr || pr.companyId !== companyId) throw new NotFoundError("Purchase request not found");
    const allowed = ALLOWED_TRANSITIONS[pr.status];
    if (!allowed || !allowed.includes(status)) throw new BadRequestError(`Cannot transition purchase request from ${pr.status} to ${status}`);
    const updates: Record<string, unknown> = { status };
    if (status === "approved") {
      updates.approvedBy = actorId || null;
      updates.approvedAt = new Date();
    }
    const updated = await this.repo.update(id, updates);
    if (!updated) throw new BadRequestError(`Cannot transition purchase request from ${pr.status} to ${status}`);
    return this.getById(id, companyId);
  }

  async delete(id: string, companyId: string) {
    const pr = await this.repo.findById(id);
    if (!pr || pr.companyId !== companyId) throw new NotFoundError("Purchase request not found");
    if (pr.status !== "draft") throw new BadRequestError("Only draft purchase requests can be deleted");
    await this.repo.delete(id);
  }
}
