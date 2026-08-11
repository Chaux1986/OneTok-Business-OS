import type { ReactNode } from "react";


interface StatusBadgeProps {
  status: string;
  variant?: "success" | "warning" | "danger" | "neutral" | "brand";
  children?: ReactNode;
}


const STATUS_MAP: Record<string, "success" | "warning" | "danger" | "neutral" | "brand"> = {
  active: "success",
  approved: "success",
  completed: "success",
  posted: "success",
  paid: "success",
  won: "success",
  settled: "success",
  filed: "success",
  processed: "success",
  draft: "neutral",
  pending: "warning",
  open: "warning",
  new: "brand",
  qualified: "brand",
  in_progress: "warning",
  active_: "success",
  inactive: "danger",
  voided: "danger",
  rejected: "danger",
  lost: "danger",
  cancelled: "danger",
  revoked: "danger",
  overdue: "danger",
};


export function StatusBadge({ status, variant, children }: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase().replace(/[\s-]/g, "_");
  const v = variant || STATUS_MAP[normalizedStatus] || "neutral";
  const cls = `badge-${v}`;

  return (
    <span className={cls}>
      {children || status}
    </span>
  );
}
