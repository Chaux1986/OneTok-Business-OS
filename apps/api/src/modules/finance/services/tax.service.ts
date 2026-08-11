import { BadRequestError, NotFoundError } from "@onetok/shared";
import { mulDecimal, subDecimal } from "../../accounting/money.js";
import type { TaxReturnRepository } from "../repositories/tax.repository.js";
import type { CreateTaxReturnDtoType } from "../dto/tax.dto.js";


const GST_RATE = "0.10";

export class TaxReturnService {
  constructor(private readonly repo: TaxReturnRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const taxReturn = await this.repo.findById(id);
    if (!taxReturn || taxReturn.companyId !== companyId) throw new NotFoundError("Tax return not found");
    return taxReturn;
  }

  async create(data: CreateTaxReturnDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      taxType: data.taxType || "GST",
      period: data.period,
      startDate: data.startDate,
      endDate: data.endDate,
      status: "draft",
    });
  }

  async calculateFromInvoices(id: string, companyId: string, totalSales: string, totalPurchases: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Tax return not found");
    if (existing.status === "filed") {
      throw new BadRequestError("Cannot recalculate a filed tax return");
    }

    const taxOnSales = mulDecimal(totalSales, GST_RATE);
    const taxOnPurchases = mulDecimal(totalPurchases, GST_RATE);
    const netTaxPayable = subDecimal(taxOnSales, taxOnPurchases);

    return this.repo.update(id, {
      totalSales,
      totalPurchases,
      taxOnSales,
      taxOnPurchases,
      netTaxPayable,
    });
  }

  async file(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Tax return not found");
    if (existing.status === "filed") {
      throw new BadRequestError("Tax return is already filed");
    }
    return this.repo.update(id, { status: "filed", filedDate: new Date().toISOString().split("T")[0] });
  }
}
