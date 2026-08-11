import { NotFoundError } from "@onetok/shared";
import type { SupplierEvaluationRepository } from "../repositories/supplier-evaluation.repository.js";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { UserRepository } from "../../auth/repositories/user.repository.js";
import type { CreateSupplierEvaluationDtoType } from "../dto/supplier-evaluation.dto.js";
import { addDecimal, divDecimal } from "../../accounting/money.js";

export class SupplierEvaluationService {
  constructor(
    private readonly repo: SupplierEvaluationRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async list(companyId: string, supplierId?: string) {
    if (supplierId) return this.repo.findBySupplierId(supplierId, companyId);
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const evaluation = await this.repo.findById(id);
    if (!evaluation || evaluation.companyId !== companyId) throw new NotFoundError("Supplier evaluation not found");
    const criteria = await this.repo.findCriteriaByEvaluationId(id);
    return { ...evaluation, criteria };
  }

  async create(data: CreateSupplierEvaluationDtoType & { companyId: string }) {
    const supplier = await this.supplierRepo.findById(data.supplierId);
    if (!supplier || supplier.companyId !== data.companyId) throw new NotFoundError("Supplier not found");
    if (data.evaluatedBy) {
      const user = await this.userRepo.findById(data.evaluatedBy);
      if (!user || user.companyId !== data.companyId) throw new NotFoundError("User not found");
    }
    let scoreSum = "0";
    for (const c of data.criteria) {
      scoreSum = addDecimal(scoreSum, c.score);
    }
    const avgScore = divDecimal(scoreSum, String(data.criteria.length));

    const evaluation = await this.repo.create({
      companyId: data.companyId,
      supplierId: data.supplierId,
      evaluatedBy: data.evaluatedBy || null,
      overallRating: avgScore,
      notes: data.notes || null,
    });

    const criteriaInserts = data.criteria.map((c) => ({
      criterionName: c.criterionName,
      score: c.score,
      maxScore: c.maxScore,
      comments: c.comments || null,
    }));

    await this.repo.createCriteria(criteriaInserts.map((c) => ({ ...c, evaluationId: evaluation.id })));
    return this.getById(evaluation.id, data.companyId);
  }

  async delete(id: string, companyId: string) {
    const evaluation = await this.repo.findById(id);
    if (!evaluation || evaluation.companyId !== companyId) throw new NotFoundError("Supplier evaluation not found");
    await this.repo.delete(id);
  }
}
