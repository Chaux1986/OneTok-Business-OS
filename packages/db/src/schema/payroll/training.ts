import { pgTable, text, timestamp, date, uuid, boolean, integer, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";

export const trainingCourses = pgTable("training_courses", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  provider: text("provider"),
  duration: text("duration"),
  cost: decimal("cost", { precision: 19, scale: 4 }),
  category: text("category"),
  status: text("status").notNull().default("active"),
  isMandatory: boolean("is_mandatory").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const employeeTraining = pgTable("employee_training", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  courseId: uuid("course_id").notNull().references(() => trainingCourses.id, { onDelete: "cascade" }),
  enrollmentDate: date("enrollment_date"),
  completionDate: date("completion_date"),
  status: text("status").notNull().default("enrolled"),
  score: integer("score"),
  certificateUrl: text("certificate_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const trainingCourseRelations = relations(trainingCourses, ({ one, many }) => ({
  company: one(companies, { fields: [trainingCourses.companyId], references: [companies.id] }),
  enrollments: many(employeeTraining),
}));

export const employeeTrainingRelations = relations(employeeTraining, ({ one }) => ({
  company: one(companies, { fields: [employeeTraining.companyId], references: [companies.id] }),
  employee: one(employees, { fields: [employeeTraining.employeeId], references: [employees.id] }),
  course: one(trainingCourses, { fields: [employeeTraining.courseId], references: [trainingCourses.id] }),
}));
