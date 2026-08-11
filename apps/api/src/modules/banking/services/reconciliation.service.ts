import { NotFoundError, BadRequestError } from "@onetok/shared";
import { addDecimal, subDecimal, gtDecimal, isZeroDecimal } from "../../accounting/money.js";
import type { ReconciliationRepository } from "../repositories/reconciliation.repository.js";
import type { BankAccountRepository } from "../repositories/bank-account.repository.js";
import type { BankTransactionRepository } from "../repositories/bank-transaction.repository.js";
import type { BankStatementRepository } from "../repositories/bank-statement.repository.js";
import type { CreateReconciliationDtoType } from "../dto/reconciliation.dto.js";


export class ReconciliationService {
  constructor(
    private readonly repo: ReconciliationRepository,
    private readonly accountRepo: BankAccountRepository,
    private readonly txRepo: BankTransactionRepository,
    private readonly stmtRepo?: BankStatementRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");

    const account = await this.accountRepo.findById(rec.bankAccountId);
    const entries = await this.repo.findEntriesByReconciliationId(id);
    const txDetails = await Promise.all(
      entries.map(async (e) => {
        const tx = await this.txRepo.findById(e.bankTransactionId);
        return { ...e, transaction: tx };
      }),
    );

    return { ...rec, accountName: account?.name || "", accountNumber: account?.accountNumber || "", entries: txDetails };
  }

  async start(data: CreateReconciliationDtoType & { companyId: string; createdBy?: string }) {
    const account = await this.accountRepo.findById(data.bankAccountId);
    if (!account || account.companyId !== data.companyId) throw new NotFoundError("Bank account not found");

    const activeRecs = await this.repo.findByBankAccountId(data.bankAccountId, "draft");
    if (activeRecs.length > 0) throw new BadRequestError("An active reconciliation is already in progress for this account");

    const number = await this.repo.getNextNumber(data.companyId);

    const rec = await this.repo.create({
      companyId: data.companyId,
      bankAccountId: data.bankAccountId,
      number,
      statementDate: data.statementDate,
      statementEndBalance: data.statementEndBalance,
      calculatedBalance: account.currentBalance || "0",
      difference: subDecimal(data.statementEndBalance, account.currentBalance || "0"),
      status: "draft",
      notes: data.notes || null,
      createdBy: data.createdBy || null,
    });

    const unmatched = await this.repo.findUnmatchedByBankAccount(data.bankAccountId);
    if (unmatched.length > 0) {
      await this.repo.createEntries(
        unmatched.map((tx) => ({
          reconciliationId: rec.id,
          bankTransactionId: tx.id,
        })),
      );
    }

    return this.getById(rec.id, data.companyId);
  }

  async delete(id: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");
    if (rec.status !== "draft") throw new BadRequestError("Only draft reconciliations can be deleted");
    await this.repo.delete(id);
  }

  async toggleMatch(id: string, entryId: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");
    if (rec.status !== "draft") throw new BadRequestError("Only draft reconciliations can be edited");

    const entries = await this.repo.findEntriesByReconciliationId(id);
    const entry = entries.find((e) => e.id === entryId);
    if (!entry) throw new NotFoundError("Entry not found");

    const updatedEntry = await this.repo.updateEntry(entryId, { matched: !entry.matched });
    await this._recalculate(rec);

    return updatedEntry;
  }

  async matchAll(id: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");
    if (rec.status !== "draft") throw new BadRequestError("Only draft reconciliations can be edited");

    const entries = await this.repo.findEntriesByReconciliationId(id);
    for (const entry of entries) {
      if (!entry.matched) await this.repo.updateEntry(entry.id, { matched: true });
    }

    await this._recalculate(rec);
    return this.getById(id, companyId);
  }

  async unmatcheAll(id: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");
    if (rec.status !== "draft") throw new BadRequestError("Only draft reconciliations can be edited");

    const entries = await this.repo.findEntriesByReconciliationId(id);
    for (const entry of entries) {
      if (entry.matched) await this.repo.updateEntry(entry.id, { matched: false });
    }

    await this._recalculate(rec);
    return this.getById(id, companyId);
  }

  async complete(id: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");
    if (rec.status !== "draft") throw new BadRequestError("Only draft reconciliations can be completed");

    const entries = await this.repo.findEntriesByReconciliationId(id);
    const matchedEntries = entries.filter((e) => e.matched);

    for (const entry of matchedEntries) {
      await this.txRepo.update(entry.bankTransactionId, {
        reconciled: true,
        reconciledAt: new Date(),
      });
    }

    const now = new Date();
    await this.repo.update(id, {
      status: "reconciled",
      completedAt: now,
    });

    return this.getById(id, companyId);
  }

  async autoMatch(id: string, companyId: string) {
    const rec = await this.repo.findById(id);
    if (!rec || rec.companyId !== companyId) throw new NotFoundError("Reconciliation not found");
    if (rec.status !== "draft") throw new BadRequestError("Only draft reconciliations can be auto-matched");

    const entries = await this.repo.findEntriesByReconciliationId(id);
    const transactions = await this.txRepo.findByBankAccountId(rec.bankAccountId);
    let matched = 0;
    let unmatched = 0;

    for (const entry of entries) {
      if (entry.matched) {
        matched++;
        continue;
      }

      const tx = transactions.find((t) => t.id === entry.bankTransactionId);
      if (!tx) {
        unmatched++;
        continue;
      }

      const txAmount = tx.amount;

      let foundMatch = false;

      if (this.stmtRepo) {
        const stmtLines = await this.stmtRepo.findLinesByCompanyId(companyId);
        for (const line of stmtLines) {
          const lineDebit = line.debitAmount || "0";
          const lineCredit = line.creditAmount || "0";
          const lineAmount = gtDecimal(lineDebit, "0") ? lineDebit : lineCredit;

          if (isZeroDecimal(lineAmount)) continue;

          if (subDecimal(txAmount, lineAmount) === "0.0000") {
            const txRef = tx.reference || "";
            const lineRef = line.reference || "";
            const txDesc = tx.description || "";
            const lineDesc = line.description || "";

            if (
              (txRef && lineRef && txRef.toLowerCase().includes(lineRef.toLowerCase())) ||
              (txRef && lineRef && lineRef.toLowerCase().includes(txRef.toLowerCase())) ||
              (txDesc && lineDesc && txDesc.toLowerCase().includes(lineDesc.toLowerCase()))
            ) {
              await this.repo.updateEntry(entry.id, { matched: true });
              foundMatch = true;
              break;
            }
          }
        }
      }

      if (!foundMatch) {
        if (tx.reference) {
          const refMatch = transactions.filter(
            (t) => t.id !== tx.id && t.reference && t.reference.toLowerCase() === tx.reference!.toLowerCase(),
          );
          if (refMatch.length > 0) {
            await this.repo.updateEntry(entry.id, { matched: true });
            foundMatch = true;
          }
        }
      }

      if (foundMatch) {
        matched++;
      } else {
        unmatched++;
      }
    }

    await this._recalculate(rec);

    return { matched, unmatched, total: entries.length };
  }

  private async _recalculate(rec: { id: string; bankAccountId: string }) {
    const entries = await this.repo.findEntriesByReconciliationId(rec.id);
    const matchedTxIds = entries.filter((e) => e.matched).map((e) => e.bankTransactionId);

    const fullRec = await this.repo.findById(rec.id);
    if (!fullRec) return;

    const account = await this.accountRepo.findById(rec.bankAccountId);
    if (!account) return;

    let calculatedAmount = account.openingBalance || "0";
    const allTx = await this.txRepo.findByBankAccountId(rec.bankAccountId);

    for (const tx of allTx) {
      if (matchedTxIds.includes(tx.id)) {
        calculatedAmount = ["withdrawal", "fee"].includes(tx.type)
          ? subDecimal(calculatedAmount, tx.amount)
          : addDecimal(calculatedAmount, tx.amount);
      }
    }

    const statementBalance = fullRec.statementEndBalance || "0";
    await this.repo.update(rec.id, {
      calculatedBalance: calculatedAmount,
      difference: subDecimal(statementBalance, calculatedAmount),
    });
  }
}
