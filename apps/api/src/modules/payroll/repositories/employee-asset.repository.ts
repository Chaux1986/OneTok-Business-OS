import { db, employeeAssets } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class EmployeeAssetRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(employeeAssets).where(eq(employeeAssets.companyId, companyId)).orderBy(desc(employeeAssets.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(employeeAssets).where(eq(employeeAssets.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(employeeAssets).where(and(eq(employeeAssets.id, id), eq(employeeAssets.companyId, companyId))).execute();
    return row || null;
  }

  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(employeeAssets).where(and(eq(employeeAssets.employeeId, employeeId), eq(employeeAssets.companyId, companyId))).orderBy(desc(employeeAssets.createdAt)).execute();
  }

  async create(data: typeof employeeAssets.$inferInsert) {
    const [row] = await db.insert(employeeAssets).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof employeeAssets.$inferInsert>) {
    const [row] = await db.update(employeeAssets).set(data).where(eq(employeeAssets.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(employeeAssets).where(eq(employeeAssets.id, id)).returning().execute();
    return row;
  }
}
