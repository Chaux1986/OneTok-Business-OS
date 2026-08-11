import { ConflictError, NotFoundError, BadRequestError } from "@onetok/shared";
import { addDecimal, subDecimal } from "../../accounting/money.js";
import type { BankAccountRepository } from "../repositories/bank-account.repository.js";
import type { BankTransactionRepository } from "../repositories/bank-transaction.repository.js";
import type { BankTransferRepository } from "../repositories/bank-transfer.repository.js";
import type { CreateBankAccountDtoType, CreateBankTransactionDtoType, UpdateBankAccountDtoType } from "../dto/bank.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class BankAccountService {
  constructor(
    private readonly accountRepo: BankAccountRepository,
    private readonly txRepo: BankTransactionRepository,
    private readonly transferRepo: BankTransferRepository,
  ) {}

  async list(companyId: string) {
    return this.accountRepo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const acct = await this.accountRepo.findById(id);
    if (!acct || acct.companyId !== companyId) throw new NotFoundError("Bank account not found");
    return acct;
  }

  async create(data: CreateBankAccountDtoType & { companyId: string }) {
    const existing = await this.accountRepo.findByCodeAndCompany(data.code, data.companyId);
    if (existing) throw new ConflictError("Bank account code already exists");
    return this.accountRepo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      bankName: data.bankName,
      accountNumber: data.accountNumber || null,
      bsb: data.bsb || null,
      swift: data.swift || null,
      currency: data.currency || "PGK",
      openingBalance: data.openingBalance || "0",
      currentBalance: data.openingBalance || "0",
      notes: data.notes || null,
    });
  }

  async update(id: string, data: UpdateBankAccountDtoType, companyId: string) {
    const existing = await this.accountRepo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Bank account not found");
    return this.accountRepo.update(id, sanitizeUpdate(data, { nullEmpty: ["accountNumber", "bsb", "swift", "notes"], dropEmpty: ["openingBalance"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.accountRepo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Bank account not found");
    await this.transferRepo.deleteByBankAccountId(id);
    await this.accountRepo.delete(id);
  }

  async listTransactions(bankAccountId: string, companyId: string) {
    const acct = await this.accountRepo.findById(bankAccountId);
    if (!acct || acct.companyId !== companyId) throw new NotFoundError("Bank account not found");
    return this.txRepo.findByBankAccountId(bankAccountId);
  }

  async listTransactionsByCompany(companyId: string) {
    return this.txRepo.findByCompanyId(companyId);
  }

  async getTransaction(id: string, companyId: string) {
    const tx = await this.txRepo.findById(id);
    if (!tx || tx.companyId !== companyId) throw new NotFoundError("Transaction not found");
    return tx;
  }

  async createTransaction(data: CreateBankTransactionDtoType & { companyId: string }) {
    const acct = await this.accountRepo.findById(data.bankAccountId);
    if (!acct || acct.companyId !== data.companyId) throw new NotFoundError("Bank account not found");

    const number = await this.txRepo.getNextNumber(data.companyId);
    const isDebit = ["withdrawal", "fee"].includes(data.type);
    const currentBal = acct.currentBalance || "0";
    const newBal = isDebit ? subDecimal(currentBal, data.amount) : addDecimal(currentBal, data.amount);

    const tx = await this.accountRepo.createTransactionAndUpdateBalance(data.companyId, data.bankAccountId, {
      companyId: data.companyId,
      bankAccountId: data.bankAccountId,
      number,
      date: data.date,
      type: data.type,
      description: data.description || null,
      payee: data.payee || null,
      reference: data.reference || null,
      amount: data.amount,
      balance: newBal,
    }, newBal);
    if (!tx) throw new NotFoundError("Bank account not found");
    return tx;
  }
}
