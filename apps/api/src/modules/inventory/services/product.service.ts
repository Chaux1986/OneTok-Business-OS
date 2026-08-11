import { NotFoundError } from "@onetok/shared";
import type { ProductCategoryRepository, ProductRepository, StockLevelRepository, StockMovementRepository } from "../repositories/product.repository.js";
import type { CreateProductCategoryDtoType, CreateProductDtoType, UpdateProductDtoType, UpdateProductCategoryDtoType } from "../dto/inventory.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { addDecimal, mulDecimal } from "../../accounting/money.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ProductCategoryService {
  constructor(private readonly repo: ProductCategoryRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const category = await this.repo.findById(id);
    if (!category || category.companyId !== companyId) throw new NotFoundError("Category not found");
    return category;
  }

  async create(data: CreateProductCategoryDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
    });
  }

  async update(id: string, data: UpdateProductCategoryDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Category not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Category not found");
    await this.repo.delete(id);
  }
}

export class ProductService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly stockLevelRepo: StockLevelRepository,
    private readonly stockMovementRepo: StockMovementRepository,
  ) {}

  async list(companyId: string, pagination?: PaginationQuery) {
    const [data, total] = await Promise.all([
      this.productRepo.findByCompanyId(companyId, pagination),
      this.productRepo.countByCompanyId(companyId),
    ]);
    const { page = 1, limit = 25 } = pagination ?? {};
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getById(id: string, companyId: string) {
    const product = await this.productRepo.findById(id);
    if (!product || product.companyId !== companyId) throw new NotFoundError("Product not found");
    const stockLevels = await this.stockLevelRepo.findByProductId(id);
    const movements = await this.stockMovementRepo.findByProductId(id);
    return { ...product, stockLevels, movements };
  }

  async create(data: CreateProductDtoType & { companyId: string }) {
    return this.productRepo.create({
      companyId: data.companyId,
      categoryId: data.categoryId || null,
      sku: data.sku,
      name: data.name,
      description: data.description || null,
      type: data.type || "inventory",
      unit: data.unit || "each",
      costPrice: data.costPrice || "0",
      sellPrice: data.sellPrice || "0",
      taxRate: data.taxRate || "10",
      minStock: data.minStock ?? 0,
      reorderPoint: data.reorderPoint ?? 0,
      barcode: data.barcode || null,
      trackBatch: data.trackBatch ?? 0,
      trackSerial: data.trackSerial ?? 0,
    });
  }

  async update(id: string, data: UpdateProductDtoType, companyId: string) {
    const existing = await this.productRepo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Product not found");
    if (data.categoryId) {
      const category = await this.productRepo.findCategoryById(data.categoryId);
      if (!category || category.companyId !== companyId) throw new NotFoundError("Category not found");
    }
    return this.productRepo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "barcode"], dropEmpty: ["costPrice", "sellPrice", "taxRate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.productRepo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Product not found");
    await this.productRepo.delete(id);
  }

  async getStockForProduct(productId: string, companyId: string) {
    const product = await this.productRepo.findById(productId);
    if (!product || product.companyId !== companyId) throw new NotFoundError("Product not found");
    return this.stockLevelRepo.findByProductId(productId);
  }

  async getMovementsForProduct(productId: string, companyId: string) {
    const product = await this.productRepo.findById(productId);
    if (!product || product.companyId !== companyId) throw new NotFoundError("Product not found");
    return this.stockMovementRepo.findByProductId(productId);
  }

  async inventoryValuation(companyId: string) {
    const products = await this.productRepo.findByCompanyId(companyId);
    const stockLevels = await this.stockLevelRepo.findByCompanyId(companyId);
    const stockMap = new Map<string, number>();
    for (const sl of stockLevels) {
      stockMap.set(sl.productId, (stockMap.get(sl.productId) ?? 0) + sl.quantity);
    }
    const items = products.map((p) => {
      const qty = stockMap.get(p.id) ?? 0;
      const value = mulDecimal(p.costPrice, qty.toString());
      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        quantity: qty,
        costPrice: p.costPrice,
        value,
      };
    });
    const totalValue = items.reduce((sum, i) => addDecimal(sum, i.value), "0.0000");
    return { items, totalValue, count: items.length };
  }

  async lookupByBarcode(barcode: string, companyId: string) {
    return this.productRepo.findByBarcode(barcode, companyId);
  }

  async lowStock(companyId: string) {
    const products = await this.productRepo.findByCompanyId(companyId);
    const stockLevels = await this.stockLevelRepo.findByCompanyId(companyId);
    const stockMap = new Map<string, number>();
    for (const sl of stockLevels) {
      stockMap.set(sl.productId, (stockMap.get(sl.productId) ?? 0) + sl.quantity);
    }
    return products
      .filter((p) => (stockMap.get(p.id) ?? 0) <= p.minStock)
      .map((p) => ({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        quantity: stockMap.get(p.id) ?? 0,
        minStock: p.minStock,
      }));
  }
}
