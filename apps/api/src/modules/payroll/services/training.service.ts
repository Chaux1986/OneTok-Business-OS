import { NotFoundError } from "@onetok/shared";
import type { TrainingCourseRepository, EmployeeTrainingRepository } from "../repositories/training.repository.js";
import type { CreateTrainingCourseDtoType, EnrollEmployeeDtoType } from "../dto/training.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";
import type { EmployeeRepository } from "../repositories/employee.repository.js";
import { assertEmployeeInCompany } from "../payroll-guards.js";

export class TrainingCourseService {
  constructor(private readonly repo: TrainingCourseRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateTrainingCourseDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      title: data.title,
      description: data.description || null,
      provider: data.provider || null,
      duration: data.duration || null,
      cost: data.cost || null,
      category: data.category || null,
      isMandatory: data.isMandatory ?? false,
    });
  }

  async update(id: string, data: Partial<CreateTrainingCourseDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Training course not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "provider", "duration", "category"], dropEmpty: ["cost"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Training course not found");
    return this.repo.delete(id);
  }
}

export class EmployeeTrainingService {
  constructor(
    private readonly repo: EmployeeTrainingRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async enroll(data: EnrollEmployeeDtoType & { companyId: string }) {
    await assertEmployeeInCompany(this.employeeRepo, data.employeeId, data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      courseId: data.courseId,
      enrollmentDate: data.enrollmentDate || null,
    });
  }

  async updateEnrollment(id: string, data: Partial<{ status: string; completionDate: string; score: number; certificateUrl: string; notes: string }>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Enrollment not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["status", "completionDate", "certificateUrl", "notes"] }));
  }

  async deleteEnrollment(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Enrollment not found");
    return this.repo.delete(id);
  }
}
