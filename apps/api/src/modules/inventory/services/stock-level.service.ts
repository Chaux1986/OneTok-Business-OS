import { BadRequestError, NotFoundError } from "@onetok/shared";
import type { StockLevelRepository, StockMovementRepository, ProductRepository } from "../repositories/product.repository.js";
import type { BranchRepository } from "../../auth/repositories/branch.repository.js";
import type { AdjustStockDtoType, TransferStockDtoType } from "../dto/inventory.dto.js";

export class StockLevelService {
  constructor(
    private readonly stockLevelRepo: StockLevelRepository,
    private readonly stockMovementRepo: StockMovementRepository,
    private readonly productRepo: ProductRepository,
    private readonly branchRepo: BranchRepository,
  ) {}

  async listByCompany(companyId: string) {
    return this.stockLevelRepo.findByCompanyId(companyId);
  }

  async adjustStock(data: AdjustStockDtoType & { companyId: string; createdBy: string }) {
    const product = await this.productRepo.findById(data.productId);
    if (!product || product.companyId !== data.companyId) throw new NotFoundError("Product not found");
    const branch = await this.branchRepo.findById(data.branchId);
    if (!branch || branch.companyId !== data.companyId) throw new NotFoundError("Branch not found");

    let delta: number;
    if (data.type === "in") {
      if (data.quantity === 0) throw new BadRequestError("Quantity must be greater than zero");
      delta = data.quantity;
    } else if (data.type === "out") {
      if (data.quantity === 0) throw new BadRequestError("Quantity must be greater than zero");
      const current = await this.stockLevelRepo.findByProductAndBranch(data.productId, data.branchId, data.companyId);
      const currentQty = current?.quantity ?? 0;
      if (currentQty < data.quantity) throw new BadRequestError("Insufficient stock");
      delta = -data.quantity;
    } else {
      const current = await this.stockLevelRepo.findByProductAndBranch(data.productId, data.branchId, data.companyId);
      delta = data.quantity - (current?.quantity ?? 0);
    }

    if (delta !== 0) {
      await this.stockLevelRepo.atomicAdjust(data.productId, data.branchId, data.companyId, delta);
    }

    return this.stockMovementRepo.create({
      companyId: data.companyId,
      productId: data.productId,
      branchId: data.branchId,
      type: data.type,
      quantity: data.type === "out" ? -data.quantity : data.quantity,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });
  }

  async listMovements(companyId: string) {
    return this.stockMovementRepo.findByCompanyId(companyId);
  }

  async transferStock(data: TransferStockDtoType & { companyId: string; createdBy: string }) {
    const product = await this.productRepo.findById(data.productId);
    if (!product || product.companyId !== data.companyId) throw new NotFoundError("Product not found");
    const fromBranch = await this.branchRepo.findById(data.fromBranchId);
    if (!fromBranch || fromBranch.companyId !== data.companyId) throw new NotFoundError("Source branch not found");
    const toBranch = await this.branchRepo.findById(data.toBranchId);
    if (!toBranch || toBranch.companyId !== data.companyId) throw new NotFoundError("Destination branch not found");

    const movement = await this.stockLevelRepo.transfer(
      {
        productId: data.productId,
        branchId: data.fromBranchId,
        companyId: data.companyId,
        quantity: data.quantity,
      },
      data.toBranchId,
      {
        companyId: data.companyId,
        productId: data.productId,
        branchId: data.fromBranchId,
        type: "transfer",
        quantity: -data.quantity,
        referenceType: "transfer",
        notes: data.notes || null,
        createdBy: data.createdBy,
      },
    );

    if (!movement) throw new BadRequestError("Insufficient stock at source branch");
    return movement;
  }
}
