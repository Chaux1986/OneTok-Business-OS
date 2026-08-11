import {
  db,
  promotions,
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

export class PromotionRepository {

  async findById(id: string) {
    const [row] = await db.select().from(promotions).where(eq(promotions.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const conditions = [eq(promotions.companyId, companyId)];
    if (pagination?.status !== undefined) {
      conditions.push(eq(promotions.isActive, pagination.status === "active"));
    }
    const query = db.select().from(promotions).where(and(...conditions));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(desc(promotions.createdAt));
    }
    return query.orderBy(desc(promotions.createdAt));
  }

  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(promotions).where(eq(promotions.companyId, companyId));
    return Number(result?.count ?? 0);
  }

  async findByCode(companyId: string, code: string) {
    const [row] = await db.select().from(promotions).where(and(eq(promotions.companyId, companyId), eq(promotions.code, code))).limit(1);
    return row ?? null;
  }

  async create(data: typeof promotions.$inferInsert) {
    const [row] = await db.insert(promotions).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof promotions.$inferInsert>) {
    const [row] = await db.update(promotions).set(data).where(eq(promotions.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(promotions).where(eq(promotions.id, id));
  }

}
