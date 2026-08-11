import { BadRequestError, NotFoundError } from "@onetok/shared";
import { subDecimal } from "../../accounting/money.js";
import type { AnnualReturnRepository } from "../repositories/annual-return.repository.js";
import type { CreateAnnualReturnDtoType } from "../dto/annual-return.dto.js";

export class AnnualReturnService {
  constructor(private readonly repo: AnnualReturnRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateAnnualReturnDtoType & { companyId: string }) {
    const totalRevenue = data.totalRevenue || "0";
    const totalExpenses = data.totalExpenses || "0";
    const taxableIncome = data.taxableIncome ?? subDecimal(totalRevenue, totalExpenses);
    const taxLiability = data.taxLiability || "0";
    const taxPaid = data.taxPaid || "0";
    const balanceDue = subDecimal(taxLiability, taxPaid);

    return this.repo.create({
      companyId: data.companyId,
      returnYear: data.returnYear,
      returnType: data.returnType,
      totalRevenue,
      totalExpenses,
      taxableIncome,
      taxLiability,
      taxPaid,
      balanceDue,
      filingDate: data.filingDate || null,
      dueDate: data.dueDate || null,
      notes: data.notes || null,
    });
  }

  async file(id: string, companyId: string, userId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Annual return not found");
    if (existing.status === "filed") throw new BadRequestError("Annual return is already filed");
    return this.repo.update(id, { status: "filed", filingDate: new Date().toISOString().split("T")[0], submittedBy: userId });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Annual return not found");
    if (existing.status === "filed") throw new BadRequestError("Cannot delete a filed annual return");
    return this.repo.delete(id);
  }
}
