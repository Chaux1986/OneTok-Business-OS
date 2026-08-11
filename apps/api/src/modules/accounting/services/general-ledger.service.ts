import type { JournalEntryRepository } from "../repositories/journal-entry.repository.js";
import type { AccountRepository } from "../repositories/account.repository.js";
import type { AccountBalanceRepository } from "../repositories/account-balance.repository.js";

export class GeneralLedgerService {
  constructor(
    private readonly journalRepo: JournalEntryRepository,
    private readonly accountRepo: AccountRepository,
    private readonly balanceRepo: AccountBalanceRepository,
  ) {}

  async getLedger(companyId: string, accountId?: string, fromDate?: string, toDate?: string) {
    const accounts = accountId
      ? [(await this.accountRepo.findById(accountId))].filter(Boolean)
      : await this.accountRepo.findByCompanyId(companyId);

    const result: {
      accountId: string; accountCode: string; accountName: string; accountType: string;
      openingBalance: number; closingBalance: number; transactions: {
        date: string; number: string; description: string; debit: number; credit: number; balance: number;
      }[];
    }[] = [];

    for (const account of accounts) {
      if (!account) continue;
      const entries = await this.journalRepo.findByCompanyId(companyId, {
        fromDate, toDate,
      });

      let runningBalance = 0;
      const isDebitNormal = ["asset", "expense", "cogs"].includes(account.type);
      const transactions: {
        date: string; number: string; description: string; debit: number; credit: number; balance: number;
      }[] = [];

      for (const entry of entries) {
        const lines = await this.journalRepo.findLinesByEntryId(entry.id);
        const line = lines.find((l) => l.accountId === account.id);
        if (!line || entry.status !== "posted") continue;
        const debit = Number(line.debit);
        const credit = Number(line.credit);
        runningBalance += isDebitNormal ? debit - credit : credit - debit;
        transactions.push({
          date: entry.date, number: entry.number, description: entry.description || "",
          debit, credit, balance: runningBalance,
        });
      }

      result.push({
        accountId: account.id, accountCode: account.code, accountName: account.name,
        accountType: account.type, openingBalance: 0, closingBalance: runningBalance,
        transactions,
      });
    }

    return result;
  }
}
