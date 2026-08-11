import { z } from "zod";

export const RefreshTokenDto = z.object({
  refreshToken: z.string().min(1, "Refresh token required"),
});

export type RefreshTokenDtoType = z.infer<typeof RefreshTokenDto>;
