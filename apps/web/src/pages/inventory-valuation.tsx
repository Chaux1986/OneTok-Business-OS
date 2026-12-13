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

  const totalQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
  const avgValue = items.length ? totalValue / items.length : 0;

  return (
    <div className="page-container">
      <PageHeaderV2 title="Inventory Valuation" subtitle="See what your stock is worth at current cost." />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total value", value: `PGK ${fmt(totalValue)}`, note: "At cost price", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Products", value: String(data?.count ?? items.length), note: "Stock-tracked items", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Total quantity", value: totalQty.toLocaleString(), note: "Units on hand", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Avg. value/item", value: `PGK ${fmt(avgValue)}`, note: "Per product", tone: "text-emerald-600 dark:text-emerald-400" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <AdvancedDataTable columns={columns} data={items} isLoading={isLoading} pageSize={20}
        exportable={true}
        exportFilename="inventory-valuation"
        title="Stock valuation"
        subtitle="Products and their current inventory value"
        emptyTitle="No inventory"
        emptyDescription="Add products and stock levels to see valuation." />
    </div>
  );
}
