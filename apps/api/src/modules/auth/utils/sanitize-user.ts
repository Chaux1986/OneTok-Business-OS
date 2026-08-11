import type { users } from "@onetok/db";

type UserRecord = typeof users.$inferSelect;

export type SafeUser = Omit<UserRecord, "passwordHash" | "twoFactorSecret">;

export function sanitizeUser(
  user: UserRecord,
): SafeUser {
  const { passwordHash: _, twoFactorSecret: __, ...safe } = user;
  return safe;
}
