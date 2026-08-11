import { BadRequestError, NotFoundError } from "@onetok/shared";
import type { ProductBatchRepository, SerialNumberRepository, StockCountRepository, ProductRepository, StockLevelRepository, StockMovementRepository, WarehouseRepository } from "../repositories/product.repository.js";
import type { BranchRepository } from "../../auth/repositories/branch.repository.js";
import type { CreateProductBatchDtoType, CreateSerialNumberDtoType, CreateStockCountDtoType, CompleteStockCountDtoType, UpdateProductBatchDtoType, UpdateSerialNumberDtoType } from "../dto/inventory.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ProductBatchService {
  constructor(
    private readonly repo: ProductBatchRepository,
    private readonly productRepo: ProductRepository,
    private readonly warehouseRepo: WarehouseRepository,
  ) {}

  async list(companyId: string) { return this.repo.findByCompanyId(companyId); }

  async listByProduct(productId: string, companyId: string) {
    const batches = await this.repo.findByProductId(productId);
    return batches.filter((b) => b.companyId === companyId);
  }

  async create(data: CreateProductBatchDtoType & { companyId: string }) {
    const product = await this.productRepo.findById(data.productId);
    if (!product || product.companyId !== data.companyId) throw new NotFoundError("Product not found");
    const warehouse = await this.warehouseRepo.findById(data.warehouseId);
    if (!warehouse || warehouse.companyId !== data.companyId) throw new NotFoundError("Warehouse not found");
    return this.repo.create({
      companyId: data.companyId,
      productId: data.productId,
      warehouseId: data.warehouseId,
      batchNo: data.batchNo,
      expiryDate: data.expiryDate || null,
      quantity: data.quantity ?? 0,
      costPrice: data.costPrice || "0",
      notes: data.notes || null,
    });
  }

  async update(id: string, data: UpdateProductBatchDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Batch not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["notes"], dropEmpty: ["expiryDate", "quantity", "costPrice"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Batch not found");
    await this.repo.delete(id);
  }
}

export class SerialNumberService {
  constructor(
    private readonly repo: SerialNumberRepository,
    private readonly productRepo: ProductRepository,
  ) {}

  async list(companyId: string) { return this.repo.findByCompanyId(companyId); }

  async listByProduct(productId: string, companyId: string) {
    const serials = await this.repo.findByProductId(productId);
    return serials.filter((s) => s.companyId === companyId);
  }

  async lookup(serialNo: string, companyId: string) {
    return this.repo.findBySerialNo(serialNo, companyId);
  }

  async create(data: CreateSerialNumberDtoType & { companyId: string }) {
    const product = await this.productRepo.findById(data.productId);
    if (!product || product.companyId !== data.companyId) throw new NotFoundError("Product not found");
    return this.repo.create({
      companyId: data.companyId,
      productId: data.productId,
      serialNo: data.serialNo,
      status: data.status || "in_stock",
    });
  }

  async update(id: string, data: UpdateSerialNumberDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Serial number not found");
    return this.repo.update(id, data);
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Serial number not found");
    await this.repo.delete(id);
  }
}

export class StockCountService {
  constructor(
    private readonly repo: StockCountRepository,
    private readonly productRepo: ProductRepository,
    private readonly stockLevelRepo: StockLevelRepository,
    private readonly stockMovementRepo: StockMovementRepository,
    private readonly warehouseRepo: WarehouseRepository,
    private readonly branchRepo: BranchRepository,
  ) {}

  async list(companyId: string) { return this.repo.findByCompanyId(companyId); }

  async getById(id: string, companyId: string) {
    const count = await this.repo.findById(id);
    if (!count || count.companyId !== companyId) throw new NotFoundError("Stock count not found");
    const items = await this.repo.findItemsByCountId(id);
    return { ...count, items };
  }

  async create(data: CreateStockCountDtoType & { companyId: string; userId: string }) {
    const warehouse = await this.warehouseRepo.findById(data.warehouseId);
    if (!warehouse || warehouse.companyId !== data.companyId) throw new NotFoundError("Warehouse not found");
    const branch = await this.branchRepo.findById(data.branchId);
    if (!branch || branch.companyId !== data.companyId) throw new NotFoundError("Branch not found");
    return this.repo.create({
      companyId: data.companyId,
      warehouseId: data.warehouseId,
      branchId: data.branchId,
      countDate: data.countDate,
      status: "draft",
      notes: data.notes || null,
      countedBy: data.userId,
    });
  }

  async complete(id: string, data: CompleteStockCountDtoType & { userId: string }, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Stock count not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft stock counts can be completed");
    if (!existing.branchId) throw new BadRequestError("Stock count has no branch");

    const updated = await this.repo.updateStatusIf(id, "draft", "completed");
    if (!updated) throw new BadRequestError("Stock count is already completed");

    for (const item of data.items) {
      const product = await this.productRepo.findById(item.productId);
      if (!product || product.companyId !== companyId) throw new NotFoundError("Product not found");

      const diff = item.countedQuantity - item.systemQuantity;
      await this.repo.createItem({
        countId: id,
        productId: item.productId,
        systemQuantity: item.systemQuantity,
        countedQuantity: item.countedQuantity,
        difference: diff,
        notes: item.notes || null,
      });
      if (diff !== 0) {
        await this.stockLevelRepo.setQuantity(item.productId, existing.branchId, companyId, item.countedQuantity);
        await this.stockMovementRepo.create({
          companyId,
          productId: item.productId,
          branchId: existing.branchId,
          type: "adjustment",
          quantity: diff,
          referenceType: "stock_count",
          referenceId: id,
          notes: `Stock count adjustment (${diff >= 0 ? "+" : ""}${diff})`,
          createdBy: data.userId,
        });
      }
    }

    return updated;
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Stock count not found");
    if (existing.status !== "draft") throw new BadRequestError("Only draft stock counts can be deleted");
    await this.repo.delete(id);
  }
}
