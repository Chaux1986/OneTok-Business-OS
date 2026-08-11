import { z } from "zod";

export const LoginDto = z.object({
  email: z
    .email()
    .trim()
    .toLowerCase(),

  password: z
    .string()
    .min(1),
});

export type LoginDtoType = z.infer<typeof LoginDto>;
