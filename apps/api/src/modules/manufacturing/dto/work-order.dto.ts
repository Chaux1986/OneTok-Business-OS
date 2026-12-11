import { z } from "zod";
import { moneyInputSchema } from "../../../lib/zod-money.js";

export const CreateWorkOrderDto = z.object({
  productName: z.string().min(1).max(255),
  description: z.string().optional(),
  quantityPlanned: z.number().int().min(1).default(1),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedCost: z.string().default("0"),
  notes: z.string().optional(),
});
export type CreateWorkOrderDtoType = z.infer<typeof CreateWorkOrderDto>;

export const CreateBomItemDto = z.object({
  itemName: z.string().min(1).max(255),
  description: z.string().optional(),
  quantity: z.string().default("1"),
  unit: z.string().default("pcs"),
  unitCost: z.string().default("0"),
  type: z.enum(["material", "labor", "overhead", "subcontractor"]).default("material"),
});
export type CreateBomItemDtoType = z.infer<typeof CreateBomItemDto>;

export const CompleteWorkOrderDto = z.object({
  quantityProduced: z.number().positive(),
});
export type CompleteWorkOrderDtoType = z.infer<typeof CompleteWorkOrderDto>;

export const UpdateBomActualCostDto = z.object({
  actualCost: moneyInputSchema,
});
export type UpdateBomActualCostDtoType = z.infer<typeof UpdateBomActualCostDto>;
