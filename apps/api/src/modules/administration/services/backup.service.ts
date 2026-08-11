import { NotFoundError } from "@onetok/shared";
import type { BackupJobRepository } from "../repositories/backup.repository.js";
import type { CreateBackupJobDtoType } from "../dto/backup.dto.js";

export class BackupJobService {
  constructor(private readonly repo: BackupJobRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const job = await this.repo.findById(id);
    if (!job || job.companyId !== companyId) throw new NotFoundError("Backup job not found");
    return job;
  }

  async create(data: CreateBackupJobDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      backupType: data.backupType || null,
      schedule: data.schedule || null,
      status: data.status || "idle",
      lastBackupAt: data.lastBackupAt ? new Date(data.lastBackupAt) : null,
      location: data.location || null,
    });
  }

  async update(id: string, data: Partial<CreateBackupJobDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Backup job not found");
    return this.repo.update(id, {
      ...data,
      lastBackupAt: data.lastBackupAt ? new Date(data.lastBackupAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Backup job not found");
    return this.repo.delete(id);
  }
}
