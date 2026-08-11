import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

export const CreateProductCategoryDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
});
export type CreateProductCategoryDtoType = z.infer<typeof CreateProductCategoryDto>;

export const UpdateProductCategoryDto = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
}).strict();
export type UpdateProductCategoryDtoType = z.infer<typeof UpdateProductCategoryDto>;

export const CreateProductDto = z.object({
  categoryId: z.string().uuid().optional(),
  sku: z.string().min(1).max(50),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.enum(["inventory", "service", "non_inventory"]).default("inventory"),
  unit: z.string().default("each"),
  costPrice: moneyStringSchema.default("0"),
  sellPrice: moneyStringSchema.default("0"),
  taxRate: percentStringSchema.default("10"),
  minStock: z.number().int().nonnegative().default(0),
  reorderPoint: z.number().int().nonnegative().default(0),
  barcode: z.string().optional(),
  trackBatch: z.number().int().min(0).max(1).default(0),
  trackSerial: z.number().int().min(0).max(1).default(0),
});
export type CreateProductDtoType = z.infer<typeof CreateProductDto>;

export const UpdateProductDto = z.object({
  categoryId: z.string().uuid().optional().nullable(),
  sku: z.string().min(1).max(50).optional(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
  type: z.enum(["inventory", "service", "non_inventory"]).optional(),
  unit: z.string().optional(),
  costPrice: moneyStringSchema.optional(),
  sellPrice: moneyStringSchema.optional(),
  taxRate: percentStringSchema.optional(),
  minStock: z.number().int().nonnegative().optional(),
  reorderPoint: z.number().int().nonnegative().optional(),
  barcode: z.string().optional().nullable(),
  trackBatch: z.number().int().min(0).max(1).optional(),
  trackSerial: z.number().int().min(0).max(1).optional(),
  isActive: z.boolean().optional(),
}).strict();
export type UpdateProductDtoType = z.infer<typeof UpdateProductDto>;

export const AdjustStockDto = z.object({
  productId: z.string().uuid(),
  branchId: z.string().uuid(),
  type: z.enum(["in", "out", "adjustment"]),
  quantity: z.number().int().nonnegative(),
  notes: z.string().optional(),
});
export type AdjustStockDtoType = z.infer<typeof AdjustStockDto>;

export const CreateWarehouseDto = z.object({
  name: z.string().min(1).max(255),
  code: z.string().min(1).max(50),
  address: z.string().optional(),
});
export type CreateWarehouseDtoType = z.infer<typeof CreateWarehouseDto>;

export const UpdateWarehouseDto = z.object({
  name: z.string().min(1).max(255).optional(),
  code: z.string().min(1).max(50).optional(),
  address: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
}).strict();
export type UpdateWarehouseDtoType = z.infer<typeof UpdateWarehouseDto>;

export const TransferStockDto = z.object({
  productId: z.string().uuid(),
  fromBranchId: z.string().uuid(),
  toBranchId: z.string().uuid(),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
}).refine((d) => d.fromBranchId !== d.toBranchId, {
  message: "Source and destination branch must differ",
  path: ["toBranchId"],
});
export type TransferStockDtoType = z.infer<typeof TransferStockDto>;

export const CreateProductBatchDto = z.object({
  productId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  batchNo: z.string().min(1),
  expiryDate: z.string().optional(),
  quantity: z.number().int().nonnegative().default(0),
  costPrice: moneyStringSchema.default("0"),
  notes: z.string().optional(),
});
export type CreateProductBatchDtoType = z.infer<typeof CreateProductBatchDto>;

export const UpdateProductBatchDto = z.object({
  batchNo: z.string().min(1).optional(),
  expiryDate: z.string().optional().nullable(),
  quantity: z.number().int().nonnegative().optional(),
  costPrice: moneyStringSchema.optional(),
  notes: z.string().optional().nullable(),
}).strict();
export type UpdateProductBatchDtoType = z.infer<typeof UpdateProductBatchDto>;

const serialNumberStatusSchema = z.enum(["in_stock", "sold", "reserved", "returned", "damaged"]);

export const CreateSerialNumberDto = z.object({
  productId: z.string().uuid(),
  serialNo: z.string().min(1),
  status: serialNumberStatusSchema.default("in_stock"),
});
export type CreateSerialNumberDtoType = z.infer<typeof CreateSerialNumberDto>;

export const UpdateSerialNumberDto = z.object({
  serialNo: z.string().min(1).optional(),
  status: serialNumberStatusSchema.optional(),
}).strict();
export type UpdateSerialNumberDtoType = z.infer<typeof UpdateSerialNumberDto>;

export const CreateStockCountDto = z.object({
  warehouseId: z.string().uuid(),
  branchId: z.string().uuid(),
  countDate: z.string().min(1, "Count date is required"),
  notes: z.string().optional(),
});
export type CreateStockCountDtoType = z.infer<typeof CreateStockCountDto>;

export const CountItemDto = z.object({
  productId: z.string().uuid(),
  systemQuantity: z.number().int().nonnegative(),
  countedQuantity: z.number().int().nonnegative(),
  notes: z.string().optional(),
});

export const CompleteStockCountDto = z.object({
  items: z.array(CountItemDto).min(1),
});
export type CompleteStockCountDtoType = z.infer<typeof CompleteStockCountDto>;
