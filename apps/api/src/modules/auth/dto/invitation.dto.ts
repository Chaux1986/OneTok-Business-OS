import { z } from "zod";

export const InviteUserDto = z.object({
  email: z
    .email()
    .trim()
    .toLowerCase(),

  role: z
    .enum(["admin", "member"])
    .default("member"),
});

export type InviteUserDtoType =
  z.infer<typeof InviteUserDto>;


export const AcceptInviteDto = z.object({
  token: z.string().min(1),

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
    .min(1)
    .max(100),

  lastName: z
    .string()
    .trim()
    .max(100)
    .optional(),
});

export type AcceptInviteDtoType =
  z.infer<typeof AcceptInviteDto>;
