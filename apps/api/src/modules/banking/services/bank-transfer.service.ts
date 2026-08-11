import { NotFoundError } from "@onetok/shared";
import type { BankTransferRepository } from "../repositories/bank-transfer.repository.js";
import type { BankAccountRepository } from "../repositories/bank-account.repository.js";
import type { CreateBankTransferDtoType } from "../dto/bank-transfer.dto.js";

export class BankTransferService {
  constructor(
    private readonly repo: BankTransferRepository,
    private readonly accountRepo: BankAccountRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Bank transfer not found");
    return item;
  }

  async create(data: CreateBankTransferDtoType & { companyId: string; createdBy: string }) {
    const [fromAcct, toAcct] = await Promise.all([
      this.accountRepo.findById(data.fromBankAccountId),
      this.accountRepo.findById(data.toBankAccountId),
    ]);
    if (!fromAcct || fromAcct.companyId !== data.companyId) throw new NotFoundError("Source bank account not found");
    if (!toAcct || toAcct.companyId !== data.companyId) throw new NotFoundError("Destination bank account not found");

    const number = await this.repo.getNextNumber(data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      fromBankAccountId: data.fromBankAccountId,
      toBankAccountId: data.toBankAccountId,
      number,
      date: new Date(data.date),
      amount: data.amount,
      description: data.description || null,
      reference: data.reference || null,
      createdBy: data.createdBy,
    });
  }

  async delete(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Bank transfer not found");
    await this.repo.delete(id);
  }
}
