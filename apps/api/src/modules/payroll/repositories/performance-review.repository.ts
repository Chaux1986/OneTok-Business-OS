import { db, performanceReviews } from "@onetok/db";
import { eq, desc, and } from "drizzle-orm";

export class PerformanceReviewRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(performanceReviews).where(eq(performanceReviews.companyId, companyId)).orderBy(desc(performanceReviews.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(performanceReviews).where(eq(performanceReviews.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(performanceReviews).where(and(eq(performanceReviews.id, id), eq(performanceReviews.companyId, companyId))).execute();
    return row || null;
  }

  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(performanceReviews).where(and(eq(performanceReviews.employeeId, employeeId), eq(performanceReviews.companyId, companyId))).orderBy(desc(performanceReviews.createdAt)).execute();
  }

  async create(data: typeof performanceReviews.$inferInsert) {
    const [row] = await db.insert(performanceReviews).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof performanceReviews.$inferInsert>) {
    const [row] = await db.update(performanceReviews).set(data).where(eq(performanceReviews.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(performanceReviews).where(eq(performanceReviews.id, id)).returning().execute();
    return row;
  }
}
