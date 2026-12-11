import { z } from "zod";
import { moneyStringSchema, moneyInputSchema } from "../../../lib/zod-money.js";

export const CreateFixedAssetDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  category: z.string().optional(),
  purchaseDate: z.string().min(1),
  purchaseCost: moneyStringSchema.default("0"),
  residualValue: moneyStringSchema.default("0"),
  usefulLifeMonths: z.string().regex(/^\d+$/, "Must be a whole number").default("60"),
  depreciationMethod: z.enum(["straight_line", "declining_balance"]).default("straight_line"),
  location: z.string().optional(),
  serialNumber: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateFixedAssetDtoType = z.infer<typeof CreateFixedAssetDto>;

export const DepreciateFixedAssetDto = z.object({
  amount: moneyInputSchema,
});
export type DepreciateFixedAssetDtoType = z.infer<typeof DepreciateFixedAssetDto>;

export const RunDepreciationDto = z.object({
  asOfDate: z.string().optional(),
});
export type RunDepreciationDtoType = z.infer<typeof RunDepreciationDto>;
