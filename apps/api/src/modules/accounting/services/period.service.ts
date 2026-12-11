import { ConflictError, NotFoundError, BadRequestError } from "@onetok/shared";
import type { AccountingPeriodRepository } from "../repositories/accounting-period.repository.js";
import type { CreatePeriodDtoType } from "../dto/period.dto.js";
import type { AccountRepository } from "../repositories/account.repository.js";
import type { AccountBalanceRepository } from "../repositories/account-balance.repository.js";
import type { JournalEntryRepository } from "../repositories/journal-entry.repository.js";
import type { PostingEngineService } from "./posting-engine.service.js";
import {
  addDecimal,
  subDecimal,
  absDecimal,
  isPositive,
  isZeroDecimal,
} from "../money.js";

export class PeriodService {
  constructor(
    private readonly periodRepo: AccountingPeriodRepository,
    private readonly accountRepo?: AccountRepository,
    private readonly balanceRepo?: AccountBalanceRepository,
    private readonly journalRepo?: JournalEntryRepository,
    private readonly postingEngine?: PostingEngineService,
  ) {}

  async list(companyId: string) {
    return this.periodRepo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const period = await this.periodRepo.findByIdInCompany(id, companyId);
    if (!period) throw new NotFoundError("Accounting period not found");
    return period;
  }

  async create(data: CreatePeriodDtoType & { companyId: string }) {
    const existing = await this.periodRepo.findOpenPeriodForDate(data.companyId, data.startDate);
    if (existing) throw new ConflictError("A period already exists for this date range");
    return this.periodRepo.create({
      companyId: data.companyId, name: data.name, startDate: data.startDate,
      endDate: data.endDate, isFiscalYear: data.isFiscalYear, status: "open",
    });
  }

  async close(id: string, companyId: string, closedBy: string) {
    const period = await this.periodRepo.findByIdInCompany(id, companyId);
    if (!period) throw new NotFoundError("Accounting period not found");
    if (period.status === "closed") throw new ConflictError("Period is already closed");

    const startDate = period.startDate;
    const endDate = period.endDate;
    const periodName = period.name;

    const journalRepo = this.journalRepo;
    const accountRepo = this.accountRepo;
    const balanceRepo = this.balanceRepo;
    const postingEngine = this.postingEngine;

    if (journalRepo && accountRepo && balanceRepo && postingEngine) {
      return this.periodRepo.withTransaction(async (tx) => {
        const latest = await this.periodRepo.findByIdInCompanyForUpdate(id, companyId, tx);
        if (!latest || latest.status === "closed") throw new ConflictError("Period is already closed");

        const unposted = await journalRepo.findByCompanyId(companyId, { status: "draft", fromDate: startDate, toDate: endDate }, tx);
        if (unposted.length > 0) throw new BadRequestError("Cannot close period: there are unposted journal entries");

        const incomeTypes = ["income", "other_income"];
        const expenseTypes = ["expense", "cogs", "other_expense"];
        const tempAccounts = await accountRepo.findByCompanyId(companyId);
        const incomeAccounts = tempAccounts.filter((a) => incomeTypes.includes(a.type));
        const expenseAccounts = tempAccounts.filter((a) => expenseTypes.includes(a.type));
        const retainedEarningsAccount = tempAccounts.find((a) => a.type === "equity" && a.code === "300");
        if (!retainedEarningsAccount) throw new BadRequestError("Retained earnings account (code 300) not found. Create it first.");

        const balances = await balanceRepo.findByCompanyIdAndPeriod(companyId, id);
        const totalIncome = balances.filter((b) => incomeAccounts.some((ia) => ia.id === b.accountId))
          .reduce((sum, b) => addDecimal(sum, subDecimal(String(b.closingCredit), String(b.closingDebit))), "0");
        const totalExpenses = balances.filter((b) => expenseAccounts.some((ea) => ea.id === b.accountId))
          .reduce((sum, b) => addDecimal(sum, subDecimal(String(b.closingDebit), String(b.closingCredit))), "0");
        const netIncome = subDecimal(totalIncome, totalExpenses);

        const closingLines: { accountId: string; debit: string; credit: string }[] = [];
        for (const ia of incomeAccounts) {
          const bal = balances.find((b) => b.accountId === ia.id);
          const amount = bal ? subDecimal(String(bal.closingCredit), String(bal.closingDebit)) : "0";
          if (!isZeroDecimal(amount)) {
            if (isPositive(amount)) {
              closingLines.push({ accountId: ia.id, debit: amount, credit: "0" });
            } else {
              closingLines.push({ accountId: ia.id, debit: "0", credit: absDecimal(amount) });
            }
          }
        }
        for (const ea of expenseAccounts) {
          const bal = balances.find((b) => b.accountId === ea.id);
          const amount = bal ? subDecimal(String(bal.closingDebit), String(bal.closingCredit)) : "0";
          if (!isZeroDecimal(amount)) {
            if (isPositive(amount)) {
              closingLines.push({ accountId: ea.id, credit: amount, debit: "0" });
            } else {
              closingLines.push({ accountId: ea.id, debit: absDecimal(amount), credit: "0" });
            }
          }
        }
        if (!isZeroDecimal(netIncome)) {
          if (isPositive(netIncome)) {
            closingLines.push({ accountId: retainedEarningsAccount.id, debit: "0", credit: netIncome });
          } else {
            closingLines.push({ accountId: retainedEarningsAccount.id, debit: absDecimal(netIncome), credit: "0" });
          }
        }

        await postingEngine.createAndPost({
          companyId, userId: closedBy, date: endDate,
          type: "closing", description: `Closing entries for period ${periodName}`,
          lines: closingLines,
        }, tx);

        const closed = await this.periodRepo.closeIfOpen(id, companyId, new Date(), closedBy, tx);
        if (!closed) throw new ConflictError("Period is already closed");
        return closed;
      });
    }

    return this.periodRepo.closeIfOpen(id, companyId, new Date(), closedBy);
  }
}
