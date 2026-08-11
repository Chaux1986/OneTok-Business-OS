import { NotFoundError } from "@onetok/shared";
import { addDecimal } from "../../accounting/money.js";
import type { ProjectRepository, ProjectTaskRepository } from "../repositories/project.repository.js";
import type { CreateProjectDtoType, CreateProjectTaskDtoType, CreateProjectExpenseDtoType } from "../dto/project.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ProjectService {
  constructor(
    private readonly projectRepo: ProjectRepository,
    private readonly taskRepo: ProjectTaskRepository,
  ) {}

  async list(companyId: string) {
    return this.projectRepo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const project = await this.projectRepo.findById(id);
    if (!project || project.companyId !== companyId) throw new NotFoundError("Project not found");
    const [tasks, expenses] = await Promise.all([
      this.taskRepo.findByProjectId(id),
      this.projectRepo.findExpensesByProjectId(id),
    ]);
    const totalExpenses = expenses.reduce((s, e) => addDecimal(s, e.amount), "0");
    return { ...project, tasks, expenses, totalExpenses };
  }

  async create(data: CreateProjectDtoType & { companyId: string }) {
    return this.projectRepo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      description: data.description || null,
      startDate: data.startDate || null,
      dueDate: data.dueDate || null,
      budget: data.budget || "0",
      currency: data.currency || "PGK",
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.projectRepo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Project not found");
    return this.projectRepo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "notes", "startDate", "dueDate"], dropEmpty: ["budget"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.projectRepo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Project not found");
    await this.projectRepo.delete(id);
  }

  async addTask(projectId: string, data: CreateProjectTaskDtoType, companyId: string) {
    const project = await this.projectRepo.findById(projectId);
    if (!project || project.companyId !== companyId) throw new NotFoundError("Project not found");
    return this.taskRepo.create({
      projectId,
      name: data.name,
      description: data.description || null,
      priority: data.priority || "medium",
      assignedTo: data.assignedTo || null,
      startDate: data.startDate || null,
      dueDate: data.dueDate || null,
      estimatedHours: data.estimatedHours || "0",
    });
  }

  async updateTask(taskId: string, data: Record<string, unknown>, companyId: string) {
    const task = await this.taskRepo.findByIdInCompany(taskId, companyId);
    if (!task) throw new NotFoundError("Task not found");
    return this.taskRepo.update(taskId, sanitizeUpdate(data, { nullEmpty: ["description", "assignedTo", "startDate", "dueDate"], dropEmpty: ["estimatedHours"] }));
  }

  async addExpense(projectId: string, data: CreateProjectExpenseDtoType & { companyId: string; createdBy?: string }) {
    const project = await this.projectRepo.findById(projectId);
    if (!project || project.companyId !== data.companyId) throw new NotFoundError("Project not found");

    const expense = await this.projectRepo.createExpense({
      projectId,
      companyId: data.companyId,
      date: data.date,
      category: data.category,
      description: data.description || null,
      amount: data.amount,
      reference: data.reference || null,
      referenceType: data.referenceType || null,
      createdBy: data.createdBy || null,
    });

    const expenses = await this.projectRepo.findExpensesByProjectId(projectId);
    const totalSpent = expenses.reduce((s, e) => addDecimal(s, e.amount), "0");
    await this.projectRepo.update(projectId, { spent: totalSpent });

    return expense;
  }

  async deleteExpense(projectId: string, expenseId: string, companyId: string) {
    const project = await this.projectRepo.findById(projectId);
    if (!project || project.companyId !== companyId) throw new NotFoundError("Project not found");

    await this.projectRepo.deleteExpense(expenseId);

    const expenses = await this.projectRepo.findExpensesByProjectId(projectId);
    const totalSpent = expenses.reduce((s, e) => addDecimal(s, e.amount), "0");
    await this.projectRepo.update(projectId, { spent: totalSpent });
  }
}
