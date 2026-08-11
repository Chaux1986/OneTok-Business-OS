const PROTECTED_KEYS = new Set([
  "id",
  "companyId",
  "createdAt",
  "updatedAt",
  "deletedAt",
  "password",
  "passwordHash",
  "refreshToken",
]);

export function sanitizeUpdate<T extends Record<string, unknown>>(
  data: T,
  opts: { nullEmpty?: string[]; dropEmpty?: string[] } = {},
): Partial<T> {
  const clean: Record<string, unknown> = { ...data };
  const nullSet = new Set(opts.nullEmpty ?? []);
  const dropSet = new Set(opts.dropEmpty ?? []);

  for (const key of Object.keys(clean)) {
    if (PROTECTED_KEYS.has(key)) delete clean[key];
    const value = clean[key];
    if (value === undefined || value === null) continue;
    if (value === "") {
      if (nullSet.has(key)) clean[key] = null;
      else if (dropSet.has(key)) delete clean[key];
    }
  }

  return clean as Partial<T>;
}
