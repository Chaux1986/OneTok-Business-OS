import { z } from "zod";

export const CreateDepartmentDto = z.object({
  name: z.string().trim().min(1).max(255),
  code: z.string().trim().max(50).optional(),
  description: z.string().trim().optional(),
  parentId: z.string().uuid().nullable().optional(),
  managerId: z.string().uuid().nullable().optional(),
});
export type CreateDepartmentDtoType = z.infer<typeof CreateDepartmentDto>;

export const UpdateDepartmentDto = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  code: z.string().trim().max(50).optional(),
  description: z.string().trim().optional(),
  parentId: z.string().uuid().nullable().optional(),
  managerId: z.string().uuid().nullable().optional(),
  isActive: z.boolean().optional(),
});
export type UpdateDepartmentDtoType = z.infer<typeof UpdateDepartmentDto>;
