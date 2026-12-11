import { z } from "zod";

export const CustomerFilterQueryDto = z.object({
  customerId: z.string().optional(),
});
export type CustomerFilterQueryDtoType = z.infer<typeof CustomerFilterQueryDto>;

export const SupplierFilterQueryDto = z.object({
  supplierId: z.string().optional(),
});
export type SupplierFilterQueryDtoType = z.infer<typeof SupplierFilterQueryDto>;

export const EmployeeFilterQueryDto = z.object({
  employeeId: z.string().optional(),
});
export type EmployeeFilterQueryDtoType = z.infer<typeof EmployeeFilterQueryDto>;

export const StatusFilterQueryDto = z.object({
  status: z.string().optional(),
});
export type StatusFilterQueryDtoType = z.infer<typeof StatusFilterQueryDto>;

export const StatusCustomerFilterQueryDto = z.object({
  status: z.string().optional(),
  customerId: z.string().optional(),
});
export type StatusCustomerFilterQueryDtoType = z.infer<typeof StatusCustomerFilterQueryDto>;

export const StatusSupplierFilterQueryDto = z.object({
  status: z.string().optional(),
  supplierId: z.string().optional(),
});
export type StatusSupplierFilterQueryDtoType = z.infer<typeof StatusSupplierFilterQueryDto>;

export const UserFilterQueryDto = z.object({
  userId: z.string().optional(),
});
export type UserFilterQueryDtoType = z.infer<typeof UserFilterQueryDto>;

export const PurchaseOrderFilterQueryDto = z.object({
  purchaseOrderId: z.string().optional(),
});
export type PurchaseOrderFilterQueryDtoType = z.infer<typeof PurchaseOrderFilterQueryDto>;

export const PendingOnlyQueryDto = z.object({
  pendingOnly: z.string().optional(),
});
export type PendingOnlyQueryDtoType = z.infer<typeof PendingOnlyQueryDto>;

export const UsagePeriodQueryDto = z.object({
  period: z.string().optional(),
});
export type UsagePeriodQueryDtoType = z.infer<typeof UsagePeriodQueryDto>;

export const RunStatusQueryDto = z.object({
  status: z.string().optional(),
});
export type RunStatusQueryDtoType = z.infer<typeof RunStatusQueryDto>;

export const TimesheetFilterQueryDto = z.object({
  employeeId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});
export type TimesheetFilterQueryDtoType = z.infer<typeof TimesheetFilterQueryDto>;

export const DateFilterQueryDto = z.object({
  date: z.string().optional(),
});
export type DateFilterQueryDtoType = z.infer<typeof DateFilterQueryDto>;

export const BarcodeQueryDto = z.object({
  code: z.string().min(1),
});
export type BarcodeQueryDtoType = z.infer<typeof BarcodeQueryDto>;

export const AuditPageQueryDto = z.object({
  page: z.string().optional(),
});
export type AuditPageQueryDtoType = z.infer<typeof AuditPageQueryDto>;

export const SseTokenQueryDto = z.object({
  token: z.string().optional(),
});
export type SseTokenQueryDtoType = z.infer<typeof SseTokenQueryDto>;

export const NotificationListQueryDto = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
export type NotificationListQueryDtoType = z.infer<typeof NotificationListQueryDto>;
