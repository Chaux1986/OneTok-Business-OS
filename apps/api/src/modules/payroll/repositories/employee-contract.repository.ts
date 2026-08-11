import { db, employeeContracts } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class EmployeeContractRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(employeeContracts).where(eq(employeeContracts.companyId, companyId)).orderBy(desc(employeeContracts.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(employeeContracts).where(eq(employeeContracts.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(employeeContracts).where(and(eq(employeeContracts.id, id), eq(employeeContracts.companyId, companyId))).execute();
    return row || null;
  }

  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(employeeContracts).where(and(eq(employeeContracts.employeeId, employeeId), eq(employeeContracts.companyId, companyId))).orderBy(desc(employeeContracts.createdAt)).execute();
  }

  async create(data: typeof employeeContracts.$inferInsert) {
    const [row] = await db.insert(employeeContracts).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof employeeContracts.$inferInsert>) {
    const [row] = await db.update(employeeContracts).set(data).where(eq(employeeContracts.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(employeeContracts).where(eq(employeeContracts.id, id)).returning().execute();
    return row;
  }
}
