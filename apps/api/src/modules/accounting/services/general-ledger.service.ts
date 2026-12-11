import type { JournalEntryRepository } from "../repositories/journal-entry.repository.js";
import type { AccountRepository } from "../repositories/account.repository.js";
import type { AccountBalanceRepository } from "../repositories/account-balance.repository.js";
import {
  addDecimal,
  subDecimal,
} from "../money.js";

function dayBefore(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export class GeneralLedgerService {
  constructor(
    private readonly journalRepo: JournalEntryRepository,
    private readonly accountRepo: AccountRepository,
    private readonly balanceRepo: AccountBalanceRepository,
  ) {}

  async getLedger(companyId: string, accountId?: string, fromDate?: string, toDate?: string) {
    const accounts = accountId
      ? await this.accountRepo.findByIdsInCompany([accountId], companyId)
      : await this.accountRepo.findByCompanyId(companyId);

    const entries = await this.journalRepo.findByCompanyId(companyId, {
      fromDate, toDate,
    });

    const openingTotals = new Map<string, { debit: string; credit: string }>();
    if (fromDate) {
      const prior = await this.journalRepo.getTotalDebitAndCreditForDateRange(companyId, "1970-01-01", dayBefore(fromDate));
      for (const row of prior) {
        openingTotals.set(row.accountId, { debit: row.totalDebit, credit: row.totalCredit });
      }
    }

    const linesByEntry = new Map<string, Awaited<ReturnType<JournalEntryRepository["findLinesByEntryId"]>>>();
    const entryIds = entries.map((entry) => entry.id);
    const allLines = await this.journalRepo.findLinesByEntryIds(entryIds);
    for (const line of allLines) {
      const lines = linesByEntry.get(line.journalEntryId) ?? [];
      lines.push(line);
      linesByEntry.set(line.journalEntryId, lines);
    }

    const result: {
      accountId: string; accountCode: string; accountName: string; accountType: string;
      openingBalance: number; closingBalance: number; transactions: {
        date: string; number: string; description: string; debit: number; credit: number; balance: number;
      }[];
    }[] = [];

    for (const account of accounts) {
      const isDebitNormal = ["asset", "expense", "cogs"].includes(account.type);
      const prior = openingTotals.get(account.id);
      const openingString = prior
        ? (isDebitNormal ? subDecimal(prior.debit, prior.credit) : subDecimal(prior.credit, prior.debit))
        : "0";
      let running = openingString;
      const transactions: {
        date: string; number: string; description: string; debit: number; credit: number; balance: number;
      }[] = [];

      for (const entry of entries) {
        if (entry.status !== "posted") continue;
        const line = (linesByEntry.get(entry.id) ?? []).find((l) => l.accountId === account.id);
        if (!line) continue;
        const debit = String(line.debit);
        const credit = String(line.credit);
        running = isDebitNormal ? addDecimal(running, subDecimal(debit, credit)) : addDecimal(running, subDecimal(credit, debit));
        transactions.push({
          date: entry.date, number: entry.number, description: entry.description || "",
          debit: Number(debit), credit: Number(credit), balance: Number(running),
        });
      }

      result.push({
        accountId: account.id, accountCode: account.code, accountName: account.name,
        accountType: account.type, openingBalance: Number(openingString), closingBalance: Number(running),
        transactions,
      });
    }

    return result;
  }
}
