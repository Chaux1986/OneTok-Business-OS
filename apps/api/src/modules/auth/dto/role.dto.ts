import { z } from "zod";

export const CreateRoleDto = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(100),

  description: z
    .string()
    .trim()
    .max(255)
    .optional(),
});

export type CreateRoleDtoType =
  z.infer<typeof CreateRoleDto>;


export const UpdateRoleDto = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  description: z
    .string()
    .trim()
    .max(255)
    .optional(),
});

export type UpdateRoleDtoType =
  z.infer<typeof UpdateRoleDto>;


export const AssignPermissionDto = z.object({
  permissionId: z.uuid(),
});

export type AssignPermissionDtoType =
  z.infer<typeof AssignPermissionDto>;
