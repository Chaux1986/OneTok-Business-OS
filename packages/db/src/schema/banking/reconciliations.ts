import { pgTable, uuid, varchar, text, timestamp, date, decimal, boolean, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { bankAccounts } from "./bankAccounts.js";
import { bankTransactions } from "./bankTransactions.js";


export const reconciliations = pgTable(
  "reconciliations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    bankAccountId: uuid("bank_account_id").notNull().references(() => bankAccounts.id, { onDelete: "cascade" }),
    number: varchar("number", { length: 50 }).notNull(),
    statementDate: date("statement_date").notNull(),
    statementEndBalance: decimal("statement_end_balance", { precision: 19, scale: 4 }).notNull().default("0"),
    calculatedBalance: decimal("calculated_balance", { precision: 19, scale: 4 }).notNull().default("0"),
    difference: decimal("difference", { precision: 19, scale: 4 }).notNull().default("0"),
    status: varchar("status", { length: 20 }).notNull().default("draft"),
    notes: text("notes"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdBy: uuid("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("reconciliations_company_idx").on(table.companyId),
    bankAccountIdx: index("reconciliations_bank_account_idx").on(table.bankAccountId),
  }),
);


export const reconciliationEntries = pgTable(
  "reconciliation_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reconciliationId: uuid("reconciliation_id").notNull().references(() => reconciliations.id, { onDelete: "cascade" }),
    bankTransactionId: uuid("bank_transaction_id").notNull().references(() => bankTransactions.id, { onDelete: "cascade" }),
    matched: boolean("matched").notNull().default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    reconciliationIdx: index("reconciliation_entries_rec_idx").on(table.reconciliationId),
    transactionIdx: index("reconciliation_entries_tx_idx").on(table.bankTransactionId),
  }),
);
