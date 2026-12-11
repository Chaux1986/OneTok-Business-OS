import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const TerminateEmployeeDto = z.object({
  endDate: z.string().min(1),
});
export type TerminateEmployeeDtoType = z.infer<typeof TerminateEmployeeDto>;

export const CreateEmployeeDto = z.object({
  employeeNumber: z.string().min(1).max(20),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().or(z.literal("")).optional(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  taxFileNumber: z.string().optional(),
  socialSecurityNumber: z.string().optional(),
  bankAccountName: z.string().optional(),
  bankAccountNumber: z.string().optional(),
  bankName: z.string().optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  startDate: z.string().min(1),
  employmentType: z.enum(["full_time", "part_time", "casual", "contract"]).default("full_time"),
  baseSalary: moneyStringSchema.default("0"),
  payFrequency: z.enum(["weekly", "fortnightly", "monthly"]).default("monthly"),
  branchId: z.string().uuid().optional(),
});
export type CreateEmployeeDtoType = z.infer<typeof CreateEmployeeDto>;

export const CreatePayRunDto = z.object({
  name: z.string().min(1).max(100),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  payDate: z.string().min(1, "Pay date is required"),
  notes: z.string().optional(),
});
export type CreatePayRunDtoType = z.infer<typeof CreatePayRunDto>;
