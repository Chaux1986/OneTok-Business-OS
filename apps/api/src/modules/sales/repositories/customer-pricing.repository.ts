import {
  db,
  customerPrices,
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

export class CustomerPricingRepository {

  async findById(id: string) {
    const [row] = await db.select().from(customerPrices).where(eq(customerPrices.id, id)).limit(1);
    return row ?? null;
  }

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(customerPrices).where(and(eq(customerPrices.customerId, customerId), eq(customerPrices.companyId, companyId))).orderBy(desc(customerPrices.createdAt));
  }

  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const conditions = [eq(customerPrices.companyId, companyId)];
    const query = db.select().from(customerPrices).where(and(...conditions));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(desc(customerPrices.createdAt));
    }
    return query.orderBy(desc(customerPrices.createdAt));
  }

  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(customerPrices).where(eq(customerPrices.companyId, companyId));
    return Number(result?.count ?? 0);
  }

  async create(data: typeof customerPrices.$inferInsert) {
    const [row] = await db.insert(customerPrices).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof customerPrices.$inferInsert>) {
    const [row] = await db.update(customerPrices).set(data).where(eq(customerPrices.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(customerPrices).where(eq(customerPrices.id, id));
  }

}
