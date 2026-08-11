import { NotFoundError } from "@onetok/shared";
import { divDecimal, mulDecimal, subDecimal } from "../../accounting/money.js";
import type { WhtRepository } from "../repositories/wht.repository.js";
import type { CreateWhtRecordDtoType } from "../dto/wht.dto.js";

export class WhtService {
  constructor(private readonly repo: WhtRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateWhtRecordDtoType & { companyId: string }) {
    const grossAmount = data.grossAmount;
    const whtRate = data.whtRate;
    const whtAmount = divDecimal(mulDecimal(grossAmount, whtRate), "100");
    const netAmount = subDecimal(grossAmount, whtAmount);

    return this.repo.create({
      companyId: data.companyId,
      supplierId: data.supplierId || null,
      recipientName: data.recipientName || null,
      recipientTaxNumber: data.recipientTaxNumber || null,
      invoiceNumber: data.invoiceNumber || null,
      grossAmount,
      whtRate,
      whtAmount,
      netAmount,
      transactionDate: data.transactionDate || null,
      filingPeriod: data.filingPeriod || null,
      notes: data.notes || null,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("WHT record not found");
    return this.repo.delete(id);
  }
}
