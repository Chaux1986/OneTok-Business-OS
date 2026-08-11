import { NotFoundError } from "@onetok/shared";
import type { PipelineRepository, PipelineStageRepository, PipelineLeadRepository } from "../repositories/pipeline.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class PipelineService {
  constructor(
    private readonly pipelineRepo: PipelineRepository,
    private readonly stageRepo: PipelineStageRepository,
    private readonly leadRepo: PipelineLeadRepository,
  ) {}

  async list(companyId: string) {
    const pipelines = await this.pipelineRepo.findByCompanyId(companyId);
    const result = [];
    for (const p of pipelines) {
      const stages = await this.stageRepo.findByPipelineId(p.id);
      const stageData = [];
      for (const s of stages) {
        const leads = await this.leadRepo.findByStageId(s.id, companyId);
        stageData.push({ ...s, leads });
      }
      result.push({ ...p, stages: stageData });
    }
    return result;
  }

  async createPipeline(data: { name: string; description?: string; companyId: string }) {
    const pipeline = await this.pipelineRepo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
    });
    const defaultStages = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
    const colors = ["#6b7280", "#3b82f6", "#f59e0b", "#8b5cf6", "#22c55e", "#ef4444"];
    for (let i = 0; i < defaultStages.length; i++) {
      await this.stageRepo.create({
        pipelineId: pipeline.id,
        name: defaultStages[i],
        color: colors[i],
        sortOrder: i,
      });
    }
    return pipeline;
  }

  async moveLead(leadId: string, stageId: string, companyId: string) {
    const stage = await this.stageRepo.findByIdInCompany(stageId, companyId);
    if (!stage) throw new NotFoundError("Stage not found");
    const lead = await this.leadRepo.updateStage(leadId, stageId, companyId);
    if (!lead) throw new NotFoundError("Lead not found");
    return lead;
  }

  async addStage(data: { pipelineId: string; name: string; color?: string; sortOrder?: number; companyId: string }) {
    const pipeline = await this.pipelineRepo.findById(data.pipelineId);
    if (!pipeline || pipeline.companyId !== data.companyId) throw new NotFoundError("Pipeline not found");
    return this.stageRepo.create({
      pipelineId: data.pipelineId,
      name: data.name,
      color: data.color,
      sortOrder: data.sortOrder,
    });
  }

  async updateStage(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.stageRepo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Stage not found");
    return this.stageRepo.update(id, sanitizeUpdate(data, { nullEmpty: ["color"], dropEmpty: ["sortOrder"] }));
  }

  async deleteStage(id: string, companyId: string) {
    const existing = await this.stageRepo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Stage not found");
    await this.stageRepo.delete(id);
  }
}
