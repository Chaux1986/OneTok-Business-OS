import { db, deductions, deductionTypes, employees } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class DeductionRepository {
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db
      .select()
      .from(deductions)
      .innerJoin(employees, eq(deductions.employeeId, employees.id))
      .where(
        and(
          eq(deductions.employeeId, employeeId),
          eq(employees.companyId, companyId),
          eq(deductions.isActive, true),
        ),
      )
      .orderBy(deductions.name);
  }

  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(deductions)
      .innerJoin(employees, eq(deductions.employeeId, employees.id))
      .where(
        and(
          eq(employees.companyId, companyId),
          eq(deductions.isActive, true),
        ),
      )
      .orderBy(deductions.name);
  }

  async findById(id: string) {
    return db
      .select()
      .from(deductions)
      .where(eq(deductions.id, id))
      .then((r) => r[0] ?? null);
  }

  async findByIdInCompany(id: string, companyId: string) {
    return db
      .select()
      .from(deductions)
      .innerJoin(employees, eq(deductions.employeeId, employees.id))
      .where(
        and(
          eq(deductions.id, id),
          eq(employees.companyId, companyId),
        ),
      )
      .then((r) => r[0] ?? null);
  }

  async create(data: typeof deductions.$inferInsert) {
    return db
      .insert(deductions)
      .values(data)
      .returning()
      .then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof deductions.$inferInsert>) {
    return db
      .update(deductions)
      .set(data)
      .where(eq(deductions.id, id))
      .returning()
      .then((r) => r[0]);
  }

  async delete(id: string) {
    return db
      .delete(deductions)
      .where(eq(deductions.id, id));
  }

  async findDeductionTypesByCompanyId(companyId: string) {
    return db
      .select()
      .from(deductionTypes)
      .where(
        and(
          eq(deductionTypes.companyId, companyId),
          eq(deductionTypes.isActive, true),
        ),
      )
      .orderBy(deductionTypes.name);
  }

  async createDeductionType(data: typeof deductionTypes.$inferInsert) {
    return db
      .insert(deductionTypes)
      .values(data)
      .returning()
      .then((r) => r[0]);
  }

  async findTypeByIdInCompany(id: string, companyId: string) {
    return db
      .select()
      .from(deductionTypes)
      .where(
        and(
          eq(deductionTypes.id, id),
          eq(deductionTypes.companyId, companyId),
        ),
      )
      .then((r) => r[0] ?? null);
  }

  async updateDeductionType(id: string, data: Partial<typeof deductionTypes.$inferInsert>, companyId: string) {
    return db
      .update(deductionTypes)
      .set(data)
      .where(and(eq(deductionTypes.id, id), eq(deductionTypes.companyId, companyId)))
      .returning()
      .then((r) => r[0]);
  }

  async deleteDeductionType(id: string, companyId: string) {
    return db
      .delete(deductionTypes)
      .where(and(eq(deductionTypes.id, id), eq(deductionTypes.companyId, companyId)));
  }
}
