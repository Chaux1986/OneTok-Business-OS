import { db, trainingCourses, employeeTraining } from "@onetok/db";
import { eq, desc, and } from "drizzle-orm";

export class TrainingCourseRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(trainingCourses).where(eq(trainingCourses.companyId, companyId)).orderBy(desc(trainingCourses.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(trainingCourses).where(eq(trainingCourses.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(trainingCourses).where(and(eq(trainingCourses.id, id), eq(trainingCourses.companyId, companyId))).execute();
    return row || null;
  }

  async create(data: typeof trainingCourses.$inferInsert) {
    const [row] = await db.insert(trainingCourses).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof trainingCourses.$inferInsert>) {
    const [row] = await db.update(trainingCourses).set(data).where(eq(trainingCourses.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(trainingCourses).where(eq(trainingCourses.id, id)).returning().execute();
    return row;
  }
}

export class EmployeeTrainingRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(employeeTraining).where(eq(employeeTraining.companyId, companyId)).orderBy(desc(employeeTraining.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(employeeTraining).where(eq(employeeTraining.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(employeeTraining).where(and(eq(employeeTraining.id, id), eq(employeeTraining.companyId, companyId))).execute();
    return row || null;
  }

  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(employeeTraining).where(and(eq(employeeTraining.employeeId, employeeId), eq(employeeTraining.companyId, companyId))).orderBy(desc(employeeTraining.createdAt)).execute();
  }

  async create(data: typeof employeeTraining.$inferInsert) {
    const [row] = await db.insert(employeeTraining).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof employeeTraining.$inferInsert>) {
    const [row] = await db.update(employeeTraining).set(data).where(eq(employeeTraining.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(employeeTraining).where(eq(employeeTraining.id, id)).returning().execute();
    return row;
  }
}
