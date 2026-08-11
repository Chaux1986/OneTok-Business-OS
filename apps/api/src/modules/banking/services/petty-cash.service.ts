import { NotFoundError } from "@onetok/shared";
import { addDecimal, subDecimal } from "../../accounting/money.js";
import type { PettyCashRepository } from "../repositories/petty-cash.repository.js";
import type { CreatePettyCashFundDtoType, CreatePettyCashTransactionDtoType, UpdatePettyCashFundDtoType } from "../dto/petty-cash.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class PettyCashService {
  constructor(private readonly repo: PettyCashRepository) {}

  async listFunds(companyId: string) {
    return this.repo.findFundsByCompanyId(companyId);
  }

  async getFund(id: string, companyId: string) {
    const fund = await this.repo.findFundById(id);
    if (!fund || fund.companyId !== companyId) throw new NotFoundError("Petty cash fund not found");
    return fund;
  }

  async createFund(data: CreatePettyCashFundDtoType & { companyId: string }) {
    return this.repo.createFund({
      companyId: data.companyId,
      name: data.name,
      custodian: data.custodian,
      openingBalance: data.openingBalance || "0",
      currentBalance: data.openingBalance || "0",
      currency: data.currency || "PGK",
      notes: data.notes || null,
    });
  }

  async updateFund(id: string, data: UpdatePettyCashFundDtoType, companyId: string) {
    const existing = await this.repo.findFundById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Petty cash fund not found");
    return this.repo.updateFund(id, sanitizeUpdate(data, { nullEmpty: ["notes", "description", "category", "receiptReference"], dropEmpty: ["openingBalance", "amount"] }));
  }

  async deleteFund(id: string, companyId: string) {
    const existing = await this.repo.findFundById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Petty cash fund not found");
    await this.repo.deleteFund(id);
  }

  async listTransactions(fundId: string, companyId: string) {
    const fund = await this.repo.findFundById(fundId);
    if (!fund || fund.companyId !== companyId) throw new NotFoundError("Petty cash fund not found");
    return this.repo.findTransactionsByFundId(fundId);
  }

  async createTransaction(data: CreatePettyCashTransactionDtoType & { companyId: string }) {
    const fund = await this.repo.findFundById(data.fundId);
    if (!fund || fund.companyId !== data.companyId) throw new NotFoundError("Petty cash fund not found");

    const amount = data.amount;
    const currentBal = fund.currentBalance || "0";
    const newBal = data.type === "top_up" ? addDecimal(currentBal, amount) : subDecimal(currentBal, amount);

    const tx = await this.repo.createTransactionAndUpdateBalance(data.fundId, data.companyId, {
      fundId: data.fundId,
      companyId: data.companyId,
      date: new Date(data.date),
      type: data.type,
      description: data.description || null,
      category: data.category || null,
      amount: data.amount,
      receiptReference: data.receiptReference || null,
    }, newBal);
    if (!tx) throw new NotFoundError("Petty cash fund not found");
    return tx;
  }
}
