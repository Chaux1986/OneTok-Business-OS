import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";

interface LowStockItem {
  productId: string; sku: string; name: string;
  quantity: number; minStock: number;
}

export function LowStockReportPage() {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["low-stock-report"],
    queryFn: async () => { const { data } = await api.get("/products/reports/low-stock"); return data.data as LowStockItem[]; },
  });

  const columns: ColumnDef<LowStockItem>[] = [
    { accessorKey: "sku", header: "SKU", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.sku}</span> },
    { accessorKey: "name", header: "Product", cell: ({ row }) => <Link to={`/products/${row.original.productId}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.name}</Link> },
    { accessorKey: "quantity", header: "On Hand", cell: ({ row }) => <span className="text-sm font-mono font-bold text-red-600">{row.original.quantity}</span> },
    { accessorKey: "minStock", header: "Min Stock", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{row.original.minStock}</span> },
    { id: "deficit", header: "Deficit", cell: ({ row }) => <span className="text-sm font-mono text-red-600">{row.original.minStock - row.original.quantity}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Low Stock Report" subtitle="Monitor products that have fallen below their minimum stock level." />
      <div className="card">
        <AdvancedDataTable
          exportable={true}
          exportFilename="low-stock-report"
          title="All low stock products"
          subtitle="Search, sort, and export low stock products"
          columns={columns} data={items} isLoading={isLoading} pageSize={20}
          emptyTitle="All stocked up"
          emptyDescription="No products are below their minimum stock level." />
      </div>
    </div>
  );
}
