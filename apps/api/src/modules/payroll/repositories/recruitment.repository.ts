import { db, jobPostings, candidates } from "@onetok/db";
import { eq, desc, and, sql } from "drizzle-orm";

export class JobPostingRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(jobPostings).where(eq(jobPostings.companyId, companyId)).orderBy(desc(jobPostings.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(jobPostings).where(eq(jobPostings.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(jobPostings).where(and(eq(jobPostings.id, id), eq(jobPostings.companyId, companyId))).execute();
    return row || null;
  }

  async create(data: typeof jobPostings.$inferInsert) {
    const [row] = await db.insert(jobPostings).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof jobPostings.$inferInsert>) {
    const [row] = await db.update(jobPostings).set(data).where(eq(jobPostings.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(jobPostings).where(eq(jobPostings.id, id)).returning().execute();
    return row;
  }
}

export class CandidateRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(candidates).where(eq(candidates.companyId, companyId)).orderBy(desc(candidates.createdAt)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(candidates).where(eq(candidates.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(candidates).where(and(eq(candidates.id, id), eq(candidates.companyId, companyId))).execute();
    return row || null;
  }

  async findByJobPostingId(jobPostingId: string, companyId: string) {
    return db.select().from(candidates).where(and(eq(candidates.jobPostingId, jobPostingId), eq(candidates.companyId, companyId))).orderBy(desc(candidates.createdAt)).execute();
  }

  async create(data: typeof candidates.$inferInsert) {
    const [row] = await db.insert(candidates).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof candidates.$inferInsert>) {
    const [row] = await db.update(candidates).set(data).where(eq(candidates.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(candidates).where(eq(candidates.id, id)).returning().execute();
    return row;
  }
}
