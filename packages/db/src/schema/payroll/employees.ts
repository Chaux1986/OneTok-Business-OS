import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  boolean,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  branches,
} from "../core/branches.js";

import {
  users,
} from "../core/users.js";


export const employees = pgTable(
  "employees",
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


    branchId: uuid("branch_id")
      .references(
        () => branches.id,
        { onDelete: "set null" },
      ),


    userId: uuid("user_id")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


    employeeNumber: varchar(
      "employee_number",
      { length: 20 },
    )
      .notNull(),


    firstName: varchar("first_name", {
      length: 100,
    })
      .notNull(),


    lastName: varchar("last_name", {
      length: 100,
    })
      .notNull(),


    email: varchar("email", {
      length: 255,
    }),


    phone: varchar("phone", {
      length: 50,
    }),


    dateOfBirth: date("date_of_birth"),


    gender: varchar("gender", {
      length: 20,
    }),


    maritalStatus: varchar("marital_status", {
      length: 20,
    }),


    taxFileNumber: varchar("tax_file_number", {
      length: 50,
    }),


    socialSecurityNumber: varchar(
      "social_security_number",
      { length: 50 },
    ),


    bankAccountName: varchar(
      "bank_account_name",
      { length: 100 },
    ),


    bankAccountNumber: varchar(
      "bank_account_number",
      { length: 50 },
    ),


    bankName: varchar("bank_name", {
      length: 100 },
    ),


    department: varchar("department", {
      length: 100 },
    ),


    position: varchar("position", {
      length: 100 },
    ),


    startDate: date("start_date")
      .notNull(),


    endDate: date("end_date"),


    employmentType: varchar(
      "employment_type",
      { length: 20 },
    )
      .default("full_time"),


    baseSalary: decimal("base_salary", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    payFrequency: varchar("pay_frequency", {
      length: 20,
    })
      .default("monthly"),


    isActive: boolean("is_active")
      .notNull()
      .default(true),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    companyIdx: index(
      "employees_company_idx",
    ).on(table.companyId),

    branchIdx: index(
      "employees_branch_idx",
    ).on(table.branchId),

  }),
);
