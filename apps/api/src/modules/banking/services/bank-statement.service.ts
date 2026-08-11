import { NotFoundError } from "@onetok/shared";
import type { CreateBankStatementDtoType, UpdateBankStatementDtoType } from "../dto/bank-statement.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import type { BankStatementRepository } from "../repositories/bank-statement.repository.js";
import type { BankAccountRepository } from "../repositories/bank-account.repository.js";

export class BankStatementService {
  constructor(
    private readonly repo: BankStatementRepository,
    private readonly accountRepo: BankAccountRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const statement = await this.repo.findById(id);
    if (!statement || statement.companyId !== companyId) throw new NotFoundError("Bank statement not found");
    return statement;
  }

  async upload(data: CreateBankStatementDtoType, companyId: string, uploadedBy?: string) {
    const account = await this.accountRepo.findById(data.bankAccountId);
    if (!account || account.companyId !== companyId) throw new NotFoundError("Bank account not found");

    const statement = await this.repo.create({
      companyId,
      bankAccountId: data.bankAccountId,
      statementDate: new Date(data.statementDate),
      endingBalance: data.endingBalance,
      totalDeposits: data.totalDeposits,
      totalWithdrawals: data.totalWithdrawals,
      uploadedBy: uploadedBy || null,
    });
    return statement;
  }

  async update(id: string, data: UpdateBankStatementDtoType, companyId: string) {
    const statement = await this.repo.findById(id);
    if (!statement || statement.companyId !== companyId) throw new NotFoundError("Bank statement not found");

    const clean = sanitizeUpdate(data, { nullEmpty: ["fileName"], dropEmpty: ["statementDate", "endingBalance", "totalDeposits", "totalWithdrawals"] });
    const updateData: Record<string, unknown> = {};
    if (clean.statementDate !== undefined) updateData.statementDate = new Date(clean.statementDate as string);
    if (clean.endingBalance !== undefined) updateData.endingBalance = clean.endingBalance;
    if (clean.totalDeposits !== undefined) updateData.totalDeposits = clean.totalDeposits;
    if (clean.totalWithdrawals !== undefined) updateData.totalWithdrawals = clean.totalWithdrawals;
    if (clean.fileName !== undefined) updateData.fileName = clean.fileName;
    if (clean.status !== undefined) updateData.status = clean.status;

    return this.repo.update(id, updateData);
  }

  async delete(id: string, companyId: string) {
    const statement = await this.repo.findById(id);
    if (!statement || statement.companyId !== companyId) throw new NotFoundError("Bank statement not found");
    await this.repo.delete(id);
  }

  async listLines(statementId: string, companyId: string) {
    const statement = await this.repo.findById(statementId);
    if (!statement || statement.companyId !== companyId) throw new NotFoundError("Bank statement not found");
    return this.repo.findLinesByStatementId(statementId);
  }

  async importCsvLines(statementId: string, lines: Array<{ date: string; description?: string; reference?: string; debitAmount?: string; creditAmount?: string }>, companyId: string) {
    const statement = await this.repo.findById(statementId);
    if (!statement || statement.companyId !== companyId) throw new NotFoundError("Bank statement not found");

    const createdLines = [];
    for (const line of lines) {
      const created = await this.repo.createLine({
        statementId,
        date: new Date(line.date),
        description: line.description || null,
        reference: line.reference || null,
        debitAmount: line.debitAmount || "0",
        creditAmount: line.creditAmount || "0",
      });
      createdLines.push(created);
    }
    return createdLines;
  }
}
