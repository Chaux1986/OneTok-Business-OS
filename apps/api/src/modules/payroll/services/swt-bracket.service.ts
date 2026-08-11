import { BadRequestError, NotFoundError } from "@onetok/shared";
import { ltDecimal } from "../../accounting/money.js";
import type { SwtBracketRepository } from "../repositories/swt-bracket.repository.js";
import type { CreateSwtBracketDtoType } from "../dto/swt-bracket.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SwtBracketService {
  constructor(private readonly repo: SwtBracketRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateSwtBracketDtoType & { companyId: string }) {
    await this.assertNoOverlap(data.companyId, data.fromAmount, data.toAmount);
    return this.repo.create({
      companyId: data.companyId,
      bracketOrder: data.bracketOrder,
      fromAmount: data.fromAmount,
      toAmount: data.toAmount,
      rate: data.rate,
      bracketLabel: data.bracketLabel,
    });
  }

  async update(id: string, data: Partial<CreateSwtBracketDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("SWT bracket not found");
    if (data.fromAmount !== undefined || data.toAmount !== undefined) {
      const fromAmount = data.fromAmount ?? existing.fromAmount;
      const toAmount = data.toAmount ?? existing.toAmount;
      await this.assertNoOverlap(companyId, fromAmount, toAmount, id);
    }
    return this.repo.update(id, sanitizeUpdate(data, { dropEmpty: ["bracketOrder", "fromAmount", "toAmount", "rate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("SWT bracket not found");
    return this.repo.delete(id);
  }

  private async assertNoOverlap(companyId: string, fromAmount: string, toAmount: string, excludeId?: string) {
    const brackets = await this.repo.findAllByCompanyId(companyId);
    for (const bracket of brackets) {
      if (bracket.id === excludeId) continue;
      const overlaps = ltDecimal(bracket.fromAmount, toAmount) && ltDecimal(fromAmount, bracket.toAmount);
      if (overlaps) {
        throw new BadRequestError(`SWT bracket overlaps existing bracket "${bracket.bracketLabel}"`);
      }
    }
  }
}
