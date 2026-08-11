import { z } from "zod";


export const CreateSupplierDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
  address: z.string().optional(),
  taxNumber: z.string().max(100).optional(),
  bankAccount: z.string().max(100).optional(),
  notes: z.string().optional(),
});


export type CreateSupplierDtoType = z.infer<typeof CreateSupplierDto>;


export const UpdateSupplierDto = z.object({
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  address: z.string().optional().nullable(),
  taxNumber: z.string().max(100).optional().nullable(),
  bankAccount: z.string().max(100).optional().nullable(),
  isActive: z.boolean().optional(),
  notes: z.string().optional().nullable(),
}).strict();

export type UpdateSupplierDtoType = z.infer<typeof UpdateSupplierDto>;
