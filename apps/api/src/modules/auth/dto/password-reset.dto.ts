import { z } from "zod";

export const RequestPasswordResetDto = z.object({
  email: z
    .email()
    .trim()
    .toLowerCase(),
});

export type RequestPasswordResetDtoType =
  z.infer<typeof RequestPasswordResetDto>;


export const ResetPasswordDto = z.object({
  token: z.string().min(1),

  password: z
    .string()
    .min(8)
    .max(100)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).+$/,
      "Password must contain uppercase, lowercase, number and special character",
    ),
});

export type ResetPasswordDtoType =
  z.infer<typeof ResetPasswordDto>;
