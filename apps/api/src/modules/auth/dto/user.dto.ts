import { z } from "zod";

export const AssignRoleDto = z.object({
  roleId: z.uuid(),
});

export type AssignRoleDtoType =
  z.infer<typeof AssignRoleDto>;


export const UpdateUserDto = z.object({
  firstName: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  lastName: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable(),

  isActive: z
    .boolean()
    .optional(),

  branchId: z
    .uuid()
    .optional()
    .nullable(),
});

export type UpdateUserDtoType =
  z.infer<typeof UpdateUserDto>;
