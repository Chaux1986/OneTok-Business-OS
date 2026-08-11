import { z } from "zod";

export const CreateCustomerGroupDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  color: z.string().max(20).default("blue"),
});
export type CreateCustomerGroupDtoType = z.infer<typeof CreateCustomerGroupDto>;

export const UpdateCustomerGroupDto = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
  color: z.string().max(20).optional(),
}).strict();
export type UpdateCustomerGroupDtoType = z.infer<typeof UpdateCustomerGroupDto>;
