import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateContactDto = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  position: z.string().optional(),
  address: z.string().optional(),
  type: z.enum(["contact", "lead", "customer", "supplier"]).default("contact"),
  notes: z.string().optional(),
});
export type CreateContactDtoType = z.infer<typeof CreateContactDto>;

export const UpdateContactDto = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  position: z.string().optional(),
  address: z.string().optional(),
  type: z.enum(["contact", "lead", "customer", "supplier"]).optional(),
  notes: z.string().optional(),
});
export type UpdateContactDtoType = z.infer<typeof UpdateContactDto>;

export const CreateLeadDto = z.object({
  contactId: z.string().uuid().optional(),
  title: z.string().min(1).max(255),
  value: moneyStringSchema.default("0"),
  currency: z.string().default("PGK"),
  status: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]).default("new"),
  source: z.string().optional(),
  assignedTo: z.string().optional(),
  expectedCloseDate: z.string().optional(),
  description: z.string().optional(),
});
export type CreateLeadDtoType = z.infer<typeof CreateLeadDto>;

export const UpdateLeadDto = z.object({
  contactId: z.string().uuid().optional(),
  title: z.string().min(1).max(255).optional(),
  value: moneyStringSchema.optional(),
  currency: z.string().optional(),
  status: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]).optional(),
  source: z.string().optional(),
  assignedTo: z.string().optional(),
  expectedCloseDate: z.string().optional(),
  description: z.string().optional(),
});
export type UpdateLeadDtoType = z.infer<typeof UpdateLeadDto>;

export const CreateActivityDto = z.object({
  leadId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  type: z.enum(["call", "email", "meeting", "task", "note"]),
  subject: z.string().min(1).max(255),
  description: z.string().optional(),
  dueDate: z.string().optional(),
});
export type CreateActivityDtoType = z.infer<typeof CreateActivityDto>;

export const UpdateActivityDto = z.object({
  leadId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  type: z.enum(["call", "email", "meeting", "task", "note"]).optional(),
  subject: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  dueDate: z.string().optional(),
});
export type UpdateActivityDtoType = z.infer<typeof UpdateActivityDto>;
