import { NotFoundError } from "@onetok/shared";
import type { AssignmentRepository } from "../repositories/assignment.repository.js";
import type { ProjectRepository } from "../repositories/project.repository.js";
import type { CreateAssignmentDtoType } from "../dto/assignment.dto.js";

export class AssignmentService {
  constructor(
    private readonly repo: AssignmentRepository,
    private readonly projectRepo: ProjectRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByProject(projectId: string, companyId: string) {
    const project = await this.projectRepo.findById(projectId);
    if (!project || project.companyId !== companyId) throw new NotFoundError("Project not found");
    return this.repo.findByProjectId(projectId);
  }

  async getById(id: string, companyId: string) {
    const assignment = await this.repo.findById(id);
    if (!assignment || assignment.companyId !== companyId) throw new NotFoundError("Assignment not found");
    return assignment;
  }

  async create(data: CreateAssignmentDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      projectId: data.projectId,
      employeeName: data.employeeName,
      employeeEmail: data.employeeEmail || null,
      role: data.role,
      allocation: data.allocation?.toString() || "100",
      startDate: data.startDate ? new Date(data.startDate) : null,
      endDate: data.endDate ? new Date(data.endDate) : null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateAssignmentDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Assignment not found");
    return this.repo.update(id, {
      ...data,
      allocation: data.allocation?.toString(),
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Assignment not found");
    return this.repo.delete(id);
  }
}
