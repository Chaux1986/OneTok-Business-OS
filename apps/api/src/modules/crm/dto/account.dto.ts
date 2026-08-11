import { z } from "zod";

export const CreateAccountDto = z.object({
  name: z.string().min(1).max(255),
  industry: z.string().max(100).optional(),
  website: z.string().max(255).optional(),
  phone: z.string().max(50).optional(),
  email: z.string().email().optional().or(z.literal("")),
  billingAddress: z.string().optional(),
  shippingAddress: z.string().optional(),
  type: z.enum(["customer", "vendor", "partner", "other"]).optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional(),
});

export const UpdateAccountDto = CreateAccountDto.partial();

export type CreateAccountDtoType = z.infer<typeof CreateAccountDto>;
export type UpdateAccountDtoType = z.infer<typeof UpdateAccountDto>;
