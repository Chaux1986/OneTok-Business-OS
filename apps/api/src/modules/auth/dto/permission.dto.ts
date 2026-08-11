import { z } from "zod";

export const CreatePermissionDto = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(150),

  description: z
    .string()
    .trim()
    .max(255)
    .optional(),
});

export type CreatePermissionDtoType =
  z.infer<typeof CreatePermissionDto>;
