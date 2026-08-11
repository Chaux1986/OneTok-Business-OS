import { db, pipelines, pipelineStages, leads } from "@onetok/db";
import { eq, and, asc } from "drizzle-orm";

export class PipelineRepository {
  async findById(id: string) {
    const [row] = await db.select().from(pipelines).where(eq(pipelines.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(pipelines).where(eq(pipelines.companyId, companyId)).orderBy(asc(pipelines.name));
  }
  async create(data: typeof pipelines.$inferInsert) {
    const [row] = await db.insert(pipelines).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof pipelines.$inferInsert>) {
    const [row] = await db.update(pipelines).set(data).where(eq(pipelines.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(pipelines).where(eq(pipelines.id, id));
  }
}

export class PipelineStageRepository {
  async findById(id: string) {
    const [row] = await db.select().from(pipelineStages).where(eq(pipelineStages.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db
      .select()
      .from(pipelineStages)
      .innerJoin(pipelines, eq(pipelineStages.pipelineId, pipelines.id))
      .where(
        and(eq(pipelineStages.id, id), eq(pipelines.companyId, companyId)),
      )
      .limit(1);
    return row ?? null;
  }
  async findByPipelineId(pipelineId: string) {
    return db.select().from(pipelineStages)
      .where(eq(pipelineStages.pipelineId, pipelineId))
      .orderBy(asc(pipelineStages.sortOrder));
  }
  async create(data: typeof pipelineStages.$inferInsert) {
    const [row] = await db.insert(pipelineStages).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof pipelineStages.$inferInsert>) {
    const [row] = await db.update(pipelineStages).set(data).where(eq(pipelineStages.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(pipelineStages).where(eq(pipelineStages.id, id));
  }
  async getPipelineWithStages(companyId: string) {
    const pipelineList = await this.findByPipelineId(
      (await db.select().from(pipelines).where(eq(pipelines.companyId, companyId)).limit(1))[0]?.id ?? "",
    );
    return pipelineList;
  }
}

export class PipelineLeadRepository {
  async findByStageId(stageId: string, companyId: string) {
    return db.select().from(leads)
      .where(eq(leads.pipelineStageId, stageId));
  }
  async updateStage(leadId: string, stageId: string, companyId: string) {
    const [row] = await db
      .update(leads)
      .set({ pipelineStageId: stageId })
      .where(and(eq(leads.id, leadId), eq(leads.companyId, companyId)))
      .returning();
    return row ?? null;
  }
}
