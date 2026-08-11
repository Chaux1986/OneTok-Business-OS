import { NotFoundError } from "@onetok/shared";
import type { JobPostingRepository, CandidateRepository } from "../repositories/recruitment.repository.js";
import type { CreateJobPostingDtoType, CreateCandidateDtoType } from "../dto/recruitment.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class JobPostingService {
  constructor(private readonly repo: JobPostingRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateJobPostingDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      title: data.title,
      department: data.department || null,
      location: data.location || null,
      employmentType: data.employmentType || null,
      description: data.description || null,
      requirements: data.requirements || null,
      salaryRange: data.salaryRange || null,
      closingDate: data.closingDate || null,
    });
  }

  async update(id: string, data: Partial<CreateJobPostingDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Job posting not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["department", "location", "employmentType", "description", "requirements", "salaryRange", "closingDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Job posting not found");
    return this.repo.delete(id);
  }
}

export class CandidateService {
  constructor(private readonly repo: CandidateRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByJobPosting(jobPostingId: string, companyId: string) {
    return this.repo.findByJobPostingId(jobPostingId, companyId);
  }

  async create(data: CreateCandidateDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      jobPostingId: data.jobPostingId || null,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone || null,
      resumeUrl: data.resumeUrl || null,
      coverLetter: data.coverLetter || null,
      source: data.source || null,
      notes: data.notes || null,
      appliedDate: data.appliedDate || null,
    });
  }

  async update(id: string, data: Partial<CreateCandidateDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Candidate not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["jobPostingId", "phone", "resumeUrl", "coverLetter", "source", "notes", "appliedDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Candidate not found");
    return this.repo.delete(id);
  }
}
