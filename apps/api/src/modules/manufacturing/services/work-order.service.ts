import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { WorkOrderRepository } from "../repositories/work-order.repository.js";
import type { CreateWorkOrderDtoType, CreateBomItemDtoType } from "../dto/work-order.dto.js";
import { addDecimal, mulDecimal } from "../../accounting/money.js";

export class WorkOrderService {
  constructor(private readonly repo: WorkOrderRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const order = await this.repo.findById(id);
    if (!order || order.companyId !== companyId) throw new NotFoundError("Work order not found");
    const bom = await this.repo.findBomByWorkOrderId(id);
    const totalActualCost = bom.reduce((s, i) => addDecimal(s, String(i.actualCost || 0)), "0");
    const totalEstimatedBom = bom.reduce((s, i) => addDecimal(s, String(i.totalCost || 0)), "0");
    return { ...order, bom, totalEstimatedBom, totalActualBom: totalActualCost };
  }

  async create(data: CreateWorkOrderDtoType & { companyId: string }) {
    const number = await this.repo.getNextNumber(data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      number,
      productName: data.productName,
      description: data.description || null,
      quantityPlanned: data.quantityPlanned ?? 1,
      status: "draft",
      priority: data.priority || "medium",
      startDate: data.startDate || null,
      dueDate: data.dueDate || null,
      estimatedCost: data.estimatedCost || "0",
      notes: data.notes || null,
    });
  }

  async start(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Work order not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft work orders can be started");
    return this.repo.update(id, { status: "in_progress", startDate: new Date().toISOString().split("T")[0] });
  }

  async update(id: string, companyId: string, data: Partial<CreateWorkOrderDtoType>) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Work order not found");
    return this.repo.update(id, {
      productName: data.productName,
      description: data.description || null,
      quantityPlanned: data.quantityPlanned ?? 1,
      priority: data.priority || "medium",
      startDate: data.startDate || null,
      dueDate: data.dueDate || null,
      estimatedCost: data.estimatedCost || "0",
      notes: data.notes || null,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Work order not found");
    await this.repo.delete(id);
  }

  async complete(id: string, companyId: string, quantityProduced: number) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Work order not found");
    if (existing.status !== "in_progress") throw new BadRequestError("Only in-progress work orders can be completed");
    const bom = await this.repo.findBomByWorkOrderId(id);
    const actualCost = bom.reduce((s, i) => addDecimal(s, String(i.actualCost || 0)), "0");
    return this.repo.update(id, {
      status: "completed",
      quantityProduced,
      actualCost,
      completedDate: new Date().toISOString().split("T")[0],
    });
  }

  async addBomItem(workOrderId: string, data: CreateBomItemDtoType & { companyId: string }) {
    const existing = await this.repo.findById(workOrderId);
    if (!existing || existing.companyId !== data.companyId) throw new NotFoundError("Work order not found");
    const quantity = String(data.quantity);
    const unitCost = String(data.unitCost);
    const totalCost = mulDecimal(quantity, unitCost);
    return this.repo.createBomItem({
      workOrderId,
      companyId: data.companyId,
      itemName: data.itemName,
      description: data.description || null,
      quantity: data.quantity,
      unit: data.unit || "pcs",
      unitCost: data.unitCost,
      totalCost,
      actualCost: "0",
      type: data.type || "material",
    });
  }

  async updateBomActualCost(workOrderId: string, bomItemId: string, actualCost: string, companyId: string) {
    const existing = await this.repo.findById(workOrderId);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Work order not found");
    return this.repo.updateBomItem(bomItemId, { actualCost });
  }

  async deleteBomItem(workOrderId: string, bomItemId: string, companyId: string) {
    const existing = await this.repo.findById(workOrderId);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Work order not found");
    await this.repo.deleteBomItem(bomItemId);
  }
}
