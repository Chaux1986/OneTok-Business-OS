import { NotFoundError } from "@onetok/shared";
import { mulDecimal } from "../../accounting/money.js";
import type { ExchangeRateRepository } from "../repositories/exchange-rate.repository.js";
import type { CreateExchangeRateDtoType } from "../dto/tax.dto.js";

export class ExchangeRateService {
  constructor(private readonly repo: ExchangeRateRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getRate(companyId: string, fromCurrency: string, toCurrency: string) {
    if (fromCurrency === toCurrency) return { rate: "1" };
    const rate = await this.repo.findByCompanyAndPair(companyId, fromCurrency, toCurrency);
    if (!rate) {
      throw new NotFoundError(`No exchange rate configured for ${fromCurrency} to ${toCurrency}`);
    }
    return { rate: rate.rate };
  }

  async createOrUpdate(data: CreateExchangeRateDtoType & { companyId: string }) {
    return this.repo.upsert({
      companyId: data.companyId,
      fromCurrency: data.fromCurrency,
      toCurrency: data.toCurrency,
      rate: data.rate,
    });
  }

  async convert(companyId: string, amount: string, fromCurrency: string, toCurrency: string) {
    const rateData = await this.getRate(companyId, fromCurrency, toCurrency);
    return {
      amount: mulDecimal(amount, rateData.rate),
      fromCurrency,
      toCurrency,
      rate: rateData.rate,
    };
  }
}
