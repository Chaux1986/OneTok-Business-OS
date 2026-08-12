import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  employees,
} from "./employees.js";

import {
  payRuns,
} from "./payRuns.js";

import {
  users,
} from "../core/users.js";


export const paySlips = pgTable(
  "pay_slips",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    companyId: uuid("company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),


    employeeId: uuid("employee_id")
      .notNull()
      .references(
        () => employees.id,
        { onDelete: "restrict" },
      ),


    payRunId: uuid("pay_run_id")
      .notNull()
      .references(
        () => payRuns.id,
        { onDelete: "cascade" },
      ),


    number: varchar("number", { length: 50 })
      .notNull(),


    startDate: date("start_date")
      .notNull(),


    endDate: date("end_date")
      .notNull(),


    payDate: date("pay_date")
      .notNull(),


    grossPay: decimal("gross_pay", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    tax: decimal("tax", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    superannuation: decimal("superannuation", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    totalDeductions: decimal(
      "total_deductions",
      { precision: 19, scale: 4 },
    )
      .notNull()
      .default("0"),


    netPay: decimal("net_pay", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    voidedAt: timestamp("voided_at", {
      withTimezone: true,
    }),


    voidedBy: uuid("voided_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


    voidReason: text("void_reason"),


    notes: text("notes"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    companyIdx: index(
      "pay_slips_company_idx",
    ).on(table.companyId),

    employeeIdx: index(
      "pay_slips_employee_idx",
    ).on(table.employeeId),

    payRunIdx: index(
      "pay_slips_pay_run_idx",
    ).on(table.payRunId),

    numberUnique: uniqueIndex(
      "pay_slips_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);
