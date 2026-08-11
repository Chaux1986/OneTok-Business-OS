import type { SQL } from "drizzle-orm";
import { db } from "@onetok/db";


export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  search?: string;
  status?: string;
}


export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}


export function extractPagination(query: Record<string, unknown>): PaginationQuery {
  return {
    page: Math.max(1, Number(query.page) || 1),
    limit: Math.min(100, Math.max(1, Number(query.limit) || 25)),
    sortBy: (query.sortBy as string) || undefined,
    sortOrder: (query.sortOrder as "asc" | "desc") || "asc",
    search: (query.search as string) || undefined,
    status: (query.status as string) || undefined,
  };
}


export async function paginate<T>(
  queryBuilder: (options: { limit: number; offset: number; orderBy: SQL[] }) => Promise<T[]>,
  countBuilder: () => Promise<{ count: number }[]>,
  pagination: PaginationQuery,
  defaultSort?: SQL[],
): Promise<PaginatedResult<T>> {
  const { page, limit, sortOrder } = pagination;
  const offset = (page! - 1) * limit!;

  const [data, countResult] = await Promise.all([
    queryBuilder({
      limit: limit!,
      offset,
      orderBy: defaultSort || [],
    }),
    countBuilder(),
  ]);

  const total = Number(countResult[0]?.count ?? 0);

  return {
    data,
    meta: {
      total,
      page: page!,
      limit: limit!,
      totalPages: Math.ceil(total / limit!),
    },
  };
}
