import { pgTable, text, timestamp, date, uuid, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";

export const performanceReviews = pgTable("performance_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  reviewerId: uuid("reviewer_id").references(() => employees.id, { onDelete: "set null" }),
  reviewPeriod: text("review_period").notNull(),
  reviewYear: text("review_year").notNull(),
  rating: integer("rating"),
  strengths: text("strengths"),
  areasForImprovement: text("areas_for_improvement"),
  goals: text("goals"),
  comments: text("comments"),
  status: text("status").notNull().default("draft"),
  reviewDate: date("review_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const performanceReviewRelations = relations(performanceReviews, ({ one }) => ({
  company: one(companies, { fields: [performanceReviews.companyId], references: [companies.id] }),
  employee: one(employees, { fields: [performanceReviews.employeeId], references: [employees.id] }),
  reviewer: one(employees, { fields: [performanceReviews.reviewerId], references: [employees.id] }),
}));
