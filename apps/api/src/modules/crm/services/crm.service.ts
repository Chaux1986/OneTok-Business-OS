import { NotFoundError } from "@onetok/shared";
import type { ContactRepository, LeadRepository, ActivityRepository } from "../repositories/crm.repository.js";
import type { CreateContactDtoType, CreateLeadDtoType, CreateActivityDtoType } from "../dto/crm.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ContactService {
  constructor(private readonly repo: ContactRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const contact = await this.repo.findById(id);
    if (!contact || contact.companyId !== companyId) throw new NotFoundError("Contact not found");
    return contact;
  }

  async create(data: CreateContactDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email || null,
      phone: data.phone || null,
      company: data.company || null,
      position: data.position || null,
      address: data.address || null,
      type: data.type || "contact",
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Contact not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["email", "phone", "company", "position", "address", "notes"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Contact not found");
    await this.repo.delete(id);
  }
}

export class LeadService {
  constructor(private readonly repo: LeadRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const lead = await this.repo.findById(id);
    if (!lead || lead.companyId !== companyId) throw new NotFoundError("Lead not found");
    return lead;
  }

  async create(data: CreateLeadDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      contactId: data.contactId || null,
      title: data.title,
      value: data.value != null ? String(data.value) : "0",
      currency: data.currency || "PGK",
      status: data.status || "new",
      source: data.source || null,
      assignedTo: data.assignedTo || null,
      expectedCloseDate: data.expectedCloseDate || null,
      description: data.description || null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Lead not found");
    const clean = sanitizeUpdate(data, { nullEmpty: ["source", "assignedTo", "expectedCloseDate", "description"], dropEmpty: ["value"] });
    return this.repo.update(id, clean);
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Lead not found");
    await this.repo.delete(id);
  }

  async updateStatus(id: string, status: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Lead not found");
    return this.repo.update(id, { status });
  }
}

export class ActivityService {
  constructor(private readonly repo: ActivityRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByContact(contactId: string, companyId: string) {
    return this.repo.findByContactId(contactId, companyId);
  }

  async create(data: CreateActivityDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      leadId: data.leadId || null,
      contactId: data.contactId || null,
      type: data.type,
      subject: data.subject,
      description: data.description || null,
      dueDate: data.dueDate || null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Activity not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["leadId", "contactId", "description", "dueDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Activity not found");
    await this.repo.delete(id);
  }
}
