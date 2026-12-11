import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateProjectDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  budget: moneyStringSchema.default("0"),
  currency: z.string().default("PGK"),
  notes: z.string().optional(),
});
export type CreateProjectDtoType = z.infer<typeof CreateProjectDto>;

export const UpdateProjectDto = z.object({
  code: z.string().min(1).max(20).optional(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  budget: moneyStringSchema.optional(),
  currency: z.string().optional(),
  notes: z.string().optional(),
});
export type UpdateProjectDtoType = z.infer<typeof UpdateProjectDto>;

export const CreateProjectTaskDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  assignedTo: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedHours: z.string().default("0"),
});
export type CreateProjectTaskDtoType = z.infer<typeof CreateProjectTaskDto>;

export const UpdateProjectTaskDto = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignedTo: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedHours: z.string().optional(),
});
export type UpdateProjectTaskDtoType = z.infer<typeof UpdateProjectTaskDto>;

export const CreateProjectExpenseDto = z.object({
  date: z.string().min(1),
  category: z.string().min(1).max(50),
  description: z.string().optional(),
  amount: moneyStringSchema,
  reference: z.string().optional(),
  referenceType: z.string().optional(),
});
export type CreateProjectExpenseDtoType = z.infer<typeof CreateProjectExpenseDto>;
