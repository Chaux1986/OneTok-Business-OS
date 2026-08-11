import {
  pgTable,
  uuid,
  varchar,
  integer,
  date,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  employees,
} from "./employees.js";


export const leaveRequests = pgTable(
  "leave_requests",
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
        { onDelete: "cascade" },
      ),


    leaveType: varchar("leave_type", {
      length: 30,
    })
      .notNull(),


    startDate: date("start_date")
      .notNull(),


    endDate: date("end_date")
      .notNull(),


    days: integer("days")
      .notNull(),


    reason: text("reason"),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("pending"),


    approvedBy: varchar("approved_by", {
      length: 100 },
    ),


    notes: text("notes"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    companyIdx: index(
      "leave_requests_company_idx",
    ).on(table.companyId),

    employeeIdx: index(
      "leave_requests_employee_idx",
    ).on(table.employeeId),

  }),
);
