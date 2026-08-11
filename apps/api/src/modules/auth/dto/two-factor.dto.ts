import { z } from "zod";

export const Setup2faDto = z.object({
  password: z.string().min(1, "Password is required"),
});
export type Setup2faDtoType = z.infer<typeof Setup2faDto>;

export const Enable2faDto = z.object({
  token: z.string().min(6).max(6),
});
export type Enable2faDtoType = z.infer<typeof Enable2faDto>;

export const Disable2faDto = z.object({
  password: z.string().min(1),
});
export type Disable2faDtoType = z.infer<typeof Disable2faDto>;

export const Verify2faDto = z.object({
  tempToken: z.string().min(1),
  token: z.string().min(6).max(6),
});
export type Verify2faDtoType = z.infer<typeof Verify2faDto>;
