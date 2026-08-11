import { db, supplierEvaluations, supplierEvaluationCriteria } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class SupplierEvaluationRepository {
  async findById(id: string) {
    const [row] = await db.select().from(supplierEvaluations).where(eq(supplierEvaluations.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(supplierEvaluations).where(eq(supplierEvaluations.companyId, companyId)).orderBy(desc(supplierEvaluations.evaluationDate));
  }
  async findBySupplierId(supplierId: string, companyId: string) {
    return db.select().from(supplierEvaluations).where(and(eq(supplierEvaluations.supplierId, supplierId), eq(supplierEvaluations.companyId, companyId))).orderBy(desc(supplierEvaluations.evaluationDate));
  }
  async create(data: typeof supplierEvaluations.$inferInsert) {
    const [row] = await db.insert(supplierEvaluations).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof supplierEvaluations.$inferInsert>) {
    const [row] = await db.update(supplierEvaluations).set(data).where(eq(supplierEvaluations.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(supplierEvaluations).where(eq(supplierEvaluations.id, id));
  }
  async createCriteria(records: typeof supplierEvaluationCriteria.$inferInsert[]) {
    return db.insert(supplierEvaluationCriteria).values(records).returning();
  }
  async findCriteriaByEvaluationId(evaluationId: string) {
    return db.select().from(supplierEvaluationCriteria).where(eq(supplierEvaluationCriteria.evaluationId, evaluationId));
  }
}
