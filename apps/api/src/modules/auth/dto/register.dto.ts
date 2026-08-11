import { z } from "zod";

export const RegisterDto = z.object({
  companyName: z
    .string()
    .trim()
    .min(2)
    .max(200),

  email: z
    .email()
    .trim()
    .toLowerCase(),

  password: z
    .string()
    .min(8)
    .max(100)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).+$/,
      "Password must contain uppercase, lowercase, number and special character",
    ),

  firstName: z
    .string()
    .trim()
    .min(2)
    .max(100),

  lastName: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .optional(),
});

export type RegisterDtoType = z.infer<typeof RegisterDto>;
