import {
  db,
  discounts,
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

export class DiscountRepository {

  async findById(id: string) {
    const [row] = await db.select().from(discounts).where(eq(discounts.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const conditions = [eq(discounts.companyId, companyId)];
    if (pagination?.status !== undefined) {
      conditions.push(eq(discounts.isActive, pagination.status === "active"));
    }
    const query = db.select().from(discounts).where(and(...conditions));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(desc(discounts.priority));
    }
    return query.orderBy(desc(discounts.priority));
  }

  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(discounts).where(eq(discounts.companyId, companyId));
    return Number(result?.count ?? 0);
  }

  async create(data: typeof discounts.$inferInsert) {
    const [row] = await db.insert(discounts).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof discounts.$inferInsert>) {
    const [row] = await db.update(discounts).set(data).where(eq(discounts.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(discounts).where(eq(discounts.id, id));
  }

}
