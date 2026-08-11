import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateEmployeeContractDto = z.object({
  employeeId: z.string().uuid(),
  contractType: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  probationEndDate: z.string().optional(),
  position: z.string().optional(),
  department: z.string().optional(),
  salary: moneyStringSchema.optional(),
  salaryFrequency: z.string().default("monthly"),
  workingHours: z.string().optional(),
  terms: z.string().optional(),
  documentUrl: z.string().optional(),
});
export type CreateEmployeeContractDtoType = z.infer<typeof CreateEmployeeContractDto>;
