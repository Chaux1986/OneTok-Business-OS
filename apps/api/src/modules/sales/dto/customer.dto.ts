import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";


export const CreateCustomerDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
  address: z.string().optional(),
  taxNumber: z.string().max(100).optional(),
  creditLimit: moneyStringSchema.optional(),
  notes: z.string().optional(),
});


export type CreateCustomerDtoType = z.infer<typeof CreateCustomerDto>;


export const UpdateCustomerDto = z.object({
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  address: z.string().optional().nullable(),
  taxNumber: z.string().max(100).optional().nullable(),
  creditLimit: moneyStringSchema.optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional().nullable(),
});
