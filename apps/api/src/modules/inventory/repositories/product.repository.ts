import { db, productCategories, products, stockLevels, stockMovements, warehouses, productBatches, serialNumbers, stockCounts, stockCountItems } from "@onetok/db";
import { eq, and, asc, desc, gte, sql } from "drizzle-orm";
import type { PaginationQuery } from "../../common/pagination.js";

export class ProductCategoryRepository {
  async findById(id: string) {
    const [row] = await db.select().from(productCategories).where(eq(productCategories.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(productCategories).where(eq(productCategories.companyId, companyId)).orderBy(asc(productCategories.name));
  }
  async create(data: typeof productCategories.$inferInsert) {
    const [row] = await db.insert(productCategories).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof productCategories.$inferInsert>) {
    const [row] = await db.update(productCategories).set(data).where(eq(productCategories.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(productCategories).where(eq(productCategories.id, id));
  }
}

export class ProductRepository {
  async findById(id: string) {
    const [row] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return row ?? null;
  }

  async findCategoryById(id: string) {
    const [row] = await db.select().from(productCategories).where(eq(productCategories.id, id)).limit(1);
    return row ?? null;
  }

  async findByBarcode(barcode: string, companyId: string) {
    const [row] = await db.select().from(products).where(and(eq(products.barcode, barcode), eq(products.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const query = db.select().from(products).where(eq(products.companyId, companyId));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(asc(products.sku));
    }
    return query.orderBy(asc(products.sku));
  }
  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(products).where(eq(products.companyId, companyId));
    return Number(result?.count ?? 0);
  }
  async create(data: typeof products.$inferInsert) {
    const [row] = await db.insert(products).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof products.$inferInsert>) {
    const [row] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(products).where(eq(products.id, id));
  }
}

export class StockLevelRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(stockLevels).where(eq(stockLevels.companyId, companyId));
  }

  async findByProductId(productId: string) {
    return db.select().from(stockLevels).where(eq(stockLevels.productId, productId));
  }

  async findByProductAndBranch(productId: string, branchId: string, companyId: string) {
    const [row] = await db.select().from(stockLevels)
      .where(and(
        eq(stockLevels.productId, productId),
        eq(stockLevels.branchId, branchId),
        eq(stockLevels.companyId, companyId),
      )).limit(1);
    return row ?? null;
  }
  async upsert(data: typeof stockLevels.$inferInsert & { quantity?: number }) {
    const existing = await this.findByProductAndBranch(data.productId, data.branchId, data.companyId);
    if (existing) {
      const [row] = await db.update(stockLevels)
        .set({ quantity: data.quantity ?? existing.quantity })
        .where(eq(stockLevels.id, existing.id))
        .returning();
      return row!;
    }
    const [row] = await db.insert(stockLevels).values(data).returning();
    return row;
  }

  async atomicAdjust(productId: string, branchId: string, companyId: string, delta: number) {
    const [row] = await db.insert(stockLevels)
      .values({ companyId, productId, branchId, quantity: delta })
      .onConflictDoUpdate({
        target: [stockLevels.productId, stockLevels.branchId],
        set: { quantity: sql`${stockLevels.quantity} + ${delta}` },
      })
      .returning();
    return row ?? null;
  }

  async setQuantity(productId: string, branchId: string, companyId: string, quantity: number) {
    const [row] = await db.insert(stockLevels)
      .values({ companyId, productId, branchId, quantity })
      .onConflictDoUpdate({
        target: [stockLevels.productId, stockLevels.branchId],
        set: { quantity },
      })
      .returning();
    return row ?? null;
  }

  async transfer(
    from: { productId: string; branchId: string; companyId: string; quantity: number },
    toBranchId: string,
    movementData: typeof stockMovements.$inferInsert,
  ) {
    return db.transaction(async (tx) => {
      const [fromRow] = await tx.update(stockLevels)
        .set({ quantity: sql`${stockLevels.quantity} - ${from.quantity}` })
        .where(and(
          eq(stockLevels.productId, from.productId),
          eq(stockLevels.branchId, from.branchId),
          eq(stockLevels.companyId, from.companyId),
          gte(stockLevels.quantity, from.quantity),
        ))
        .returning();
      if (!fromRow) return null;

      await tx.insert(stockLevels)
        .values({
          companyId: from.companyId,
          productId: from.productId,
          branchId: toBranchId,
          quantity: from.quantity,
        })
        .onConflictDoUpdate({
          target: [stockLevels.productId, stockLevels.branchId],
          set: { quantity: sql`${stockLevels.quantity} + ${from.quantity}` },
        });

      const [movement] = await tx.insert(stockMovements).values(movementData).returning();
      return movement;
    });
  }
}

export class StockMovementRepository {
  async create(data: typeof stockMovements.$inferInsert) {
    const [row] = await db.insert(stockMovements).values(data).returning();
    return row;
  }

  async findByProductId(productId: string) {
    return db.select().from(stockMovements)
      .where(eq(stockMovements.productId, productId))
      .orderBy(asc(stockMovements.createdAt));
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(stockMovements)
      .where(eq(stockMovements.companyId, companyId))
      .orderBy(desc(stockMovements.createdAt));
  }
}

export class WarehouseRepository {
  async findById(id: string) {
    const [row] = await db.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(warehouses).where(eq(warehouses.companyId, companyId)).orderBy(asc(warehouses.name));
  }
  async create(data: typeof warehouses.$inferInsert) {
    const [row] = await db.insert(warehouses).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof warehouses.$inferInsert>) {
    const [row] = await db.update(warehouses).set(data).where(eq(warehouses.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(warehouses).where(eq(warehouses.id, id));
  }
}

export class ProductBatchRepository {
  async findById(id: string) {
    const [row] = await db.select().from(productBatches).where(eq(productBatches.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(productBatches).where(eq(productBatches.companyId, companyId)).orderBy(desc(productBatches.createdAt));
  }
  async findByProductId(productId: string, companyId: string) {
    return db.select().from(productBatches)
      .where(and(eq(productBatches.productId, productId), eq(productBatches.companyId, companyId)))
      .orderBy(desc(productBatches.createdAt));
  }
  async create(data: typeof productBatches.$inferInsert) {
    const [row] = await db.insert(productBatches).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof productBatches.$inferInsert>) {
    const [row] = await db.update(productBatches).set(data).where(eq(productBatches.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(productBatches).where(eq(productBatches.id, id));
  }
}

export class SerialNumberRepository {
  async findById(id: string) {
    const [row] = await db.select().from(serialNumbers).where(eq(serialNumbers.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(serialNumbers).where(eq(serialNumbers.companyId, companyId)).orderBy(desc(serialNumbers.createdAt));
  }
  async findByProductId(productId: string, companyId: string) {
    return db.select().from(serialNumbers)
      .where(and(eq(serialNumbers.productId, productId), eq(serialNumbers.companyId, companyId)))
      .orderBy(desc(serialNumbers.createdAt));
  }
  async findBySerialNo(serialNo: string, companyId: string) {
    const [row] = await db.select().from(serialNumbers).where(and(eq(serialNumbers.serialNo, serialNo), eq(serialNumbers.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async create(data: typeof serialNumbers.$inferInsert) {
    const [row] = await db.insert(serialNumbers).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof serialNumbers.$inferInsert>) {
    const [row] = await db.update(serialNumbers).set(data).where(eq(serialNumbers.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(serialNumbers).where(eq(serialNumbers.id, id));
  }
}

export class StockCountRepository {
  async findById(id: string) {
    const [row] = await db.select().from(stockCounts).where(eq(stockCounts.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(stockCounts).where(eq(stockCounts.companyId, companyId)).orderBy(desc(stockCounts.createdAt));
  }
  async create(data: typeof stockCounts.$inferInsert) {
    const [row] = await db.insert(stockCounts).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof stockCounts.$inferInsert>) {
    const [row] = await db.update(stockCounts).set(data).where(eq(stockCounts.id, id)).returning();
    return row ?? null;
  }
  async updateStatusIf(id: string, from: string, to: string) {
    const [row] = await db.update(stockCounts)
      .set({ status: to })
      .where(and(eq(stockCounts.id, id), eq(stockCounts.status, from)))
      .returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(stockCounts).where(eq(stockCounts.id, id));
  }
  async findItemsByCountId(countId: string) {
    return db.select().from(stockCountItems).where(eq(stockCountItems.countId, countId));
  }
  async createItem(data: typeof stockCountItems.$inferInsert) {
    const [row] = await db.insert(stockCountItems).values(data).returning();
    return row;
  }
  async deleteItemsByCountId(countId: string) {
    await db.delete(stockCountItems).where(eq(stockCountItems.countId, countId));
  }
}
