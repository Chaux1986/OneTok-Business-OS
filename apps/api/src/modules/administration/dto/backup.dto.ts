import { z } from "zod";

export const CreateBackupJobDto = z.object({
  backupType: z.string().optional(),
  schedule: z.string().optional(),
  status: z.string().optional(),
  lastBackupAt: z.string().optional(),
  location: z.string().optional(),
});

export const UpdateBackupJobDto = CreateBackupJobDto.partial();

export type CreateBackupJobDtoType = z.infer<typeof CreateBackupJobDto>;
export type UpdateBackupJobDtoType = z.infer<typeof UpdateBackupJobDto>;
