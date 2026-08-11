import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";

interface ValuationItem {
  productId: string; sku: string; name: string;
  quantity: number; costPrice: string; value: number;
}

interface ValuationResponse {
  items: ValuationItem[]; totalValue: number; count: number;
}

const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 });

export function InventoryValuationPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["inventory-valuation"],
    queryFn: async () => { const { data } = await api.get("/products/reports/valuation"); return data.data as ValuationResponse; },
  });

  const items = data?.items ?? [];
  const totalValue = data?.totalValue ?? 0;

  const columns: ColumnDef<ValuationItem>[] = [
    { accessorKey: "sku", header: "SKU", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.sku}</span> },
    { accessorKey: "name", header: "Product", cell: ({ row }) => <Link to={`/products/${row.original.productId}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link> },
    { accessorKey: "quantity", header: "Qty", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{row.original.quantity}</span> },
    { accessorKey: "costPrice", header: "Cost", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(Number(row.original.costPrice))}</span> },
    { accessorKey: "value", header: "Total Value", cell: ({ row }) => <span className="text-sm font-mono font-semibold" style={{ color: "var(--color-text)" }}>{fmt(row.original.value)}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Inventory Valuation" subtitle={`${data?.count ?? 0} products · Total: ${fmt(totalValue)}`} />

      <div className="card mb-6">
        <div className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>Total Inventory Value</p>
          <p className="text-3xl font-bold font-mono mt-1" style={{ color: "var(--color-text)" }}>{fmt(totalValue)}</p>
        </div>
      </div>

      <div className="card">
        <AdvancedDataTable columns={columns} data={items} isLoading={isLoading} pageSize={20}
          emptyTitle="No inventory"
          emptyDescription="Add products and stock levels to see valuation." />
      </div>
    </div>
  );
}
