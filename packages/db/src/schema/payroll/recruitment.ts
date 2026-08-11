import { pgTable, text, timestamp, date, uuid, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";

export const jobPostings = pgTable("job_postings", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  department: text("department"),
  location: text("location"),
  employmentType: text("employment_type"),
  description: text("description"),
  requirements: text("requirements"),
  salaryRange: text("salary_range"),
  status: text("status").notNull().default("draft"),
  publishedDate: date("published_date"),
  closingDate: date("closing_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const candidates = pgTable("candidates", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  jobPostingId: uuid("job_posting_id").references(() => jobPostings.id, { onDelete: "set null" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  resumeUrl: text("resume_url"),
  coverLetter: text("cover_letter"),
  status: text("status").notNull().default("new"),
  source: text("source"),
  rating: text("rating"),
  notes: text("notes"),
  appliedDate: date("applied_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const jobPostingRelations = relations(jobPostings, ({ one, many }) => ({
  company: one(companies, { fields: [jobPostings.companyId], references: [companies.id] }),
  candidates: many(candidates),
}));

export const candidateRelations = relations(candidates, ({ one }) => ({
  company: one(companies, { fields: [candidates.companyId], references: [companies.id] }),
  jobPosting: one(jobPostings, { fields: [candidates.jobPostingId], references: [jobPostings.id] }),
}));
