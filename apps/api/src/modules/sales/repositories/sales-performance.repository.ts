import {
  db,
  salesPerformance,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";

export class SalesPerformanceRepository {

  async findById(id: string) {
    const [row] = await db.select().from(salesPerformance).where(eq(salesPerformance.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const conditions = [eq(salesPerformance.companyId, companyId)];
    const query = db.select().from(salesPerformance).where(and(...conditions));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(desc(salesPerformance.periodStart));
    }
    return query.orderBy(desc(salesPerformance.periodStart));
  }

  async findByUserId(userId: string, companyId: string) {
    return db.select().from(salesPerformance).where(and(eq(salesPerformance.userId, userId), eq(salesPerformance.companyId, companyId))).orderBy(desc(salesPerformance.periodStart));
  }

  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(salesPerformance).where(eq(salesPerformance.companyId, companyId));
    return Number(result?.count ?? 0);
  }

  async create(data: typeof salesPerformance.$inferInsert) {
    const [row] = await db.insert(salesPerformance).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof salesPerformance.$inferInsert>) {
    const [row] = await db.update(salesPerformance).set(data).where(eq(salesPerformance.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(salesPerformance).where(eq(salesPerformance.id, id));
  }

}
