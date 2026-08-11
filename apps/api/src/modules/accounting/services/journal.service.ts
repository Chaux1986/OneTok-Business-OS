import {
  BadRequestError,
  NotFoundError,
} from "@onetok/shared";

import type {
  JournalEntryRepository,
} from "../repositories/journal-entry.repository.js";

import type {
  AccountRepository,
} from "../repositories/account.repository.js";

import type {
  AccountingPeriodRepository,
} from "../repositories/accounting-period.repository.js";

import type {
  AccountBalanceRepository,
} from "../repositories/account-balance.repository.js";

import type {
  CreateJournalEntryDtoType,
} from "../dto/journal.dto.js";

import type {
  PaginationQuery,
} from "../../common/pagination.js";

import {
  addDecimal,
  subDecimal,
  negateDecimal,
  isZeroDecimal,
} from "../money.js";


export class JournalService {


  constructor(

    private readonly journalRepo:
      JournalEntryRepository,

    private readonly accountRepo:
      AccountRepository,

    private readonly periodRepo:
      AccountingPeriodRepository,

    private readonly balanceRepo:
      AccountBalanceRepository,

  ) {}



  async list(
    companyId: string,
    options?: PaginationQuery & {
      fromDate?: string;
      toDate?: string;
    },
  ) {

    const [data, total] =
      await Promise.all([
        this.journalRepo.findByCompanyId(
          companyId,
          options,
        ),
        this.journalRepo.countByCompanyId(
          companyId,
          options,
        ),
      ]);

    const { page = 1, limit = 25 } =
      options ?? {};

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages:
          Math.ceil(total / limit),
      },
    };

  }



  async getById(
    id: string,
    companyId: string,
  ) {

    const entry =
      await this.journalRepo.findById(id);


    if (
      !entry ||
      entry.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Journal entry not found",
      );

    }


    const lines =
      await this.journalRepo.findLinesByEntryId(
        id,
      );


    return { ...entry, lines };

  }



  async create(
    data: CreateJournalEntryDtoType & {
      companyId: string;
      userId: string;
    },
  ) {

    this.validateLines(
      data.lines.map((l) => ({
        accountId: l.accountId,
        debit: l.debit,
        credit: l.credit,
      })),
    );

    await this.assertAccountsInCompany(
      data.lines.map((l) => l.accountId),
      data.companyId,
    );


    const period =
      await this.periodRepo.findOpenPeriodForDate(
        data.companyId,
        data.date,
      );


    const number =
      await this.journalRepo.getNextNumber(
        data.companyId,
        data.type,
      );


    const entry =
      await this.journalRepo.create({
        companyId: data.companyId,
        periodId: period?.id || null,
        number,
        date: data.date,
        type: data.type,
        status: "draft",
        description: data.description || null,
        reference: data.reference || null,
        createdBy: data.userId,
      });


    await this.journalRepo.createLines(
      data.lines.map((line) => ({
        journalEntryId: entry.id,
        accountId: line.accountId,
        debit: line.debit,
        credit: line.credit,
        description: line.description || null,
      })),
    );


    return this.getById(
      entry.id,
      data.companyId,
    );

  }



  async post(
    id: string,
    companyId: string,
  ) {

    const entry =
      await this.journalRepo.findById(id);


    if (
      !entry ||
      entry.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Journal entry not found",
      );

    }


    if (entry.status !== "draft") {

      throw new BadRequestError(
        "Only draft entries can be posted",
      );

    }


    if (!entry.periodId) {

      throw new BadRequestError(
        "Cannot post: entry is not assigned to an accounting period. Ensure an open period exists for the entry date.",
      );

    }


    const period =
      await this.periodRepo.findById(
        entry.periodId,
      );


    if (
      !period ||
      period.status !== "open"
    ) {

      throw new BadRequestError(
        "Cannot post to a closed period",
      );

    }


    const lines =
      await this.journalRepo.findLinesByEntryId(
        id,
      );


    this.validateLines(lines.map((l) => ({
      accountId: l.accountId,
      debit: String(l.debit),
      credit: String(l.credit),
    })));


    const accounts =
      await this.assertAccountsInCompany(
        lines.map((l) => l.accountId),
        companyId,
      );


    for (const line of lines) {

      const account =
        accounts.find(
          (a) => a.id === line.accountId,
        );

      if (!account) continue;

      if (!account.isActive) {

        throw new BadRequestError(
          `Account ${account.code} is inactive`,
        );

      }

    }


    const claimed =
      await this.journalRepo.markPosted(id);


    if (!claimed) {

      throw new BadRequestError(
        "Only draft entries can be posted",
      );

    }


    try {

      for (const line of lines) {

        const account =
          accounts.find(
            (a) => a.id === line.accountId,
          );

        if (!account) continue;

        await this.balanceRepo.applyActivity({
          companyId,
          accountId: line.accountId,
          periodId: entry.periodId,
          debit: String(line.debit),
          credit: String(line.credit),
          isDebitNormal:
            this.isDebitNormalBalance(
              account.type,
            ),
        });

      }

    } catch (error) {

      await this.journalRepo.update(id, {
        status: "draft",
        postedAt: null,
      }).catch(() => undefined);

      throw error;

    }


    return this.getById(
      id,
      companyId,
    );

  }



  async void(
    id: string,
    companyId: string,
    userId: string,
    reason: string,
  ) {

    const entry =
      await this.journalRepo.findById(id);


    if (
      !entry ||
      entry.companyId !== companyId
    ) {

      throw new NotFoundError(
        "Journal entry not found",
      );

    }


    if (entry.status !== "posted") {

      throw new BadRequestError(
        "Only posted entries can be voided",
      );

    }


    if (!entry.periodId) {

      throw new BadRequestError(
        "Cannot void: entry has no accounting period",
      );

    }


    const lines =
      await this.journalRepo.findLinesByEntryId(
        id,
      );


    const accounts =
      await this.assertAccountsInCompany(
        lines.map((l) => l.accountId),
        companyId,
      );


    const claimed =
      await this.journalRepo.markVoided(
        id,
        userId,
        reason,
      );


    if (!claimed) {

      throw new BadRequestError(
        "Only posted entries can be voided",
      );

    }


    try {

      for (const line of lines) {

        const account =
          accounts.find(
            (a) => a.id === line.accountId,
          );

        if (!account) continue;

        await this.balanceRepo.applyActivity({
          companyId,
          accountId: line.accountId,
          periodId: entry.periodId,
          debit: negateDecimal(String(line.debit)),
          credit: negateDecimal(String(line.credit)),
          isDebitNormal:
            this.isDebitNormalBalance(
              account.type,
            ),
        });

      }

    } catch (error) {

      await this.journalRepo.update(id, {
        status: "posted",
        voidedAt: null,
        voidedBy: null,
        voidReason: null,
      }).catch(() => undefined);

      throw error;

    }


    return this.getById(id, companyId);

  }



  private async assertAccountsInCompany(
    accountIds: string[],
    companyId: string,
  ) {

    const uniqueIds =
      [...new Set(accountIds)];

    const accounts =
      await this.accountRepo.findByIdsInCompany(
        uniqueIds,
        companyId,
      );

    const foundIds =
      new Set(accounts.map((a) => a.id));

    const missing =
      uniqueIds.filter(
        (id) => !foundIds.has(id),
      );


    if (missing.length > 0) {

      throw new BadRequestError(
        "Cannot use an account that does not belong to this company",
      );

    }


    return accounts;

  }



  private validateLines(
    lines: {
      accountId: string;
      debit: string;
      credit: string;
    }[],
  ) {

    let totalDebit = "0";
    let totalCredit = "0";


    for (const line of lines) {

      const debit = line.debit || "0";
      const credit = line.credit || "0";


      if (
        this.isNegative(debit) ||
        this.isNegative(credit)
      ) {

        throw new BadRequestError(
          "Debit and credit amounts must be non-negative",
        );

      }


      if (
        !isZeroDecimal(debit) &&
        !isZeroDecimal(credit)
      ) {

        throw new BadRequestError(
          "A line cannot have both debit and credit amounts",
        );

      }


      if (
        isZeroDecimal(debit) &&
        isZeroDecimal(credit)
      ) {

        throw new BadRequestError(
          "Each line must have either a debit or credit amount",
        );

      }


      totalDebit =
        addDecimal(totalDebit, debit);
      totalCredit =
        addDecimal(totalCredit, credit);

    }


    if (
      subDecimal(totalDebit, totalCredit) !== "0.0000"
    ) {

      throw new BadRequestError(
        "Journal entry is not balanced",
      );

    }

  }


  private isNegative(
    value: string,
  ): boolean {

    const trimmed = value.trim();

    if (trimmed === "") return true;

    return /^\s*-/.test(trimmed);

  }


  private isDebitNormalBalance(
    type: string,
  ): boolean {

    return [
      "asset",
      "expense",
      "cogs",
    ].includes(type);

  }


}
