import {
  db,
  salesTargets,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  asc,
  sql,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";

export class SalesTargetRepository {

  async findById(id: string) {
    const [row] = await db.select().from(salesTargets).where(eq(salesTargets.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const conditions = [eq(salesTargets.companyId, companyId)];
    if (pagination?.status) conditions.push(eq(salesTargets.status, pagination.status));
    const query = db.select().from(salesTargets).where(and(...conditions));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(desc(salesTargets.periodStart));
    }
    return query.orderBy(desc(salesTargets.periodStart));
  }

  async countByCompanyId(companyId: string, options?: { status?: string }) {
    const conditions = [eq(salesTargets.companyId, companyId)];
    if (options?.status) conditions.push(eq(salesTargets.status, options.status));
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(salesTargets).where(and(...conditions));
    return Number(result?.count ?? 0);
  }

  async create(data: typeof salesTargets.$inferInsert) {
    const [row] = await db.insert(salesTargets).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof salesTargets.$inferInsert>) {
    const [row] = await db.update(salesTargets).set(data).where(eq(salesTargets.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(salesTargets).where(eq(salesTargets.id, id));
  }

}
