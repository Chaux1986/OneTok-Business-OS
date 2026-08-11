import { z } from "zod";

export const CreateBranchDto = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(255),

  code: z
    .string()
    .trim()
    .min(1)
    .max(50),

  address: z
    .string()
    .trim()
    .optional(),

  phone: z
    .string()
    .trim()
    .max(50)
    .optional(),

  email: z
    .email()
    .trim()
    .optional(),

  isHeadOffice: z
    .boolean()
    .optional(),
});

export type CreateBranchDtoType =
  z.infer<typeof CreateBranchDto>;


export const UpdateBranchDto = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .optional(),

  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .optional(),

  address: z
    .string()
    .trim()
    .optional(),

  phone: z
    .string()
    .trim()
    .max(50)
    .optional(),

  email: z
    .email()
    .trim()
    .optional(),

  isHeadOffice: z
    .boolean()
    .optional(),

  isActive: z
    .boolean()
    .optional(),
});

export type UpdateBranchDtoType =
  z.infer<typeof UpdateBranchDto>;
