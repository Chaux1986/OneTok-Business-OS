import type { z } from "zod";

/**
 * Parse an update body against a `.partial()` schema without letting zod's
 * `.default()` values leak in. Without this, a partial update that omits a
 * defaulted field (e.g. money with `.default("0")`) silently overwrites the
 * stored value with the default.
 */
export function parsePartial<T extends z.ZodTypeAny>(schema: T, body: unknown): z.output<T> {
  const raw = (body ?? {}) as Record<string, unknown>;
  const parsed = schema.parse(body) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (key in raw) out[key] = value;
  }
  return out as z.output<T>;
}
