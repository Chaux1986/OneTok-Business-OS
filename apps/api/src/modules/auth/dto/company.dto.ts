import { z } from "zod";

export const UpdateCompanyDto = z.object({
  name: z.string().max(255).optional(),
  legalName: z.string().max(255).optional(),
  registrationNumber: z.string().max(100).optional(),
  taxNumber: z.string().max(100).optional(),
  email: z.string().max(255).optional(),
  phone: z.string().max(50).optional(),
  address: z.string().max(500).optional(),
  country: z.string().max(100).optional(),
});
export type UpdateCompanyDtoType = z.infer<typeof UpdateCompanyDto>;
