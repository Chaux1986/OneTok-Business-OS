import { z } from "zod";

export const CreateJobPostingDto = z.object({
  title: z.string().min(1),
  department: z.string().optional(),
  location: z.string().optional(),
  employmentType: z.string().optional(),
  description: z.string().optional(),
  requirements: z.string().optional(),
  salaryRange: z.string().optional(),
  closingDate: z.string().optional(),
});
export type CreateJobPostingDtoType = z.infer<typeof CreateJobPostingDto>;

export const CreateCandidateDto = z.object({
  jobPostingId: z.string().uuid().or(z.literal("")).optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  resumeUrl: z.string().optional(),
  coverLetter: z.string().optional(),
  source: z.string().optional(),
  notes: z.string().optional(),
  appliedDate: z.string().optional(),
});
export type CreateCandidateDtoType = z.infer<typeof CreateCandidateDto>;
