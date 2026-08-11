import { NotFoundError } from "@onetok/shared";
import type { CreateBankRuleDtoType, UpdateBankRuleDtoType } from "../dto/bank-rule.dto.js";
import type { BankRuleRepository } from "../repositories/bank-rule.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class BankRuleService {
  constructor(private readonly repo: BankRuleRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const rule = await this.repo.findById(id);
    if (!rule || rule.companyId !== companyId) throw new NotFoundError("Bank rule not found");
    return rule;
  }

  async create(data: CreateBankRuleDtoType, companyId: string) {
    return this.repo.create({
      companyId,
      name: data.name,
      conditionField: data.conditionField,
      conditionOperator: data.conditionOperator,
      conditionValue: data.conditionValue,
      actionType: data.actionType,
      actionValue: data.actionValue || null,
      priority: data.priority,
    });
  }

  async update(id: string, data: UpdateBankRuleDtoType, companyId: string) {
    const rule = await this.repo.findById(id);
    if (!rule || rule.companyId !== companyId) throw new NotFoundError("Bank rule not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["actionValue"] }));
  }

  async delete(id: string, companyId: string) {
    const rule = await this.repo.findById(id);
    if (!rule || rule.companyId !== companyId) throw new NotFoundError("Bank rule not found");
    await this.repo.delete(id);
  }
}
