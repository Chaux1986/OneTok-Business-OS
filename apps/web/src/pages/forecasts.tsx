import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, EmptyState, ModalV2, FormField } from "../components/index.js";
import { useState } from "react";

export function ForecastsPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [form, setForm] = useState({ name: "", type: "revenue", fiscalYear: "", description: "" });

  const { data: rawData = [], isLoading } = useQuery({
    queryKey: ["forecasts"],
    queryFn: async () => { const { data } = await api.get("/api/forecasts"); return data.data ?? []; },
  });

  const createMutation = useMutation({
    mutationFn: async (body: typeof form) => {
      const { data } = await api.post("/api/forecasts", body);
      return data.data;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["forecasts"] }); setShowCreate(false); setForm({ name: "", type: "revenue", fiscalYear: "", description: "" }); },
  });

  const generateMutation = useMutation({
    mutationFn: async (body: { type: string; fiscalYear: string }) => {
      const { data } = await api.post("/api/forecasts/generate", body);
      return data.data;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["forecasts"] }); setShowGenerate(false); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/api/forecasts/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["forecasts"] }),
  });

  const columns = [
    { header: "Name", accessorKey: "name" },
    { header: "Type", accessorKey: "type" },
    { header: "Fiscal Year", accessorKey: "fiscalYear" },
    { header: "Method", accessorKey: "method" },
    { header: "Status", accessorKey: "status" },
  ];

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Forecasts" subtitle="Create and manage financial forecasts" actions={
        <div className="flex gap-2">
          <button onClick={() => setShowCreate(true)} className="px-4 py-2 text-sm font-medium rounded-lg border" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)", color: "var(--color-text)" }}>
            New Forecast
          </button>
          <button onClick={() => setShowGenerate(true)} className="px-4 py-2 text-sm font-medium rounded-lg text-white" style={{ backgroundColor: "#2F7D43" }}>
            Generate
          </button>
        </div>
      } />

      {isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : rawData.length === 0 ? (
        <EmptyState title="No forecasts" description="Create your first forecast to get started." />
      ) : (
        <AdvancedDataTable columns={columns} data={rawData} />
      )}

      {showCreate && (
        <ModalV2 open={showCreate} title="New Forecast" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <FormField label="Name">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </FormField>
            <FormField label="Type">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="revenue">Revenue</option>
                <option value="expense">Expense</option>
              </select>
            </FormField>
            <FormField label="Fiscal Year">
              <input value={form.fiscalYear} onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })} placeholder="YYYY" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </FormField>
            <div className="flex justify-end gap-2 pt-4">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm rounded-lg border" style={{ borderColor: "var(--color-border)" }}>Cancel</button>
              <button onClick={() => createMutation.mutate(form)} className="px-4 py-2 text-sm rounded-lg text-white" style={{ backgroundColor: "#2F7D43" }}>Create</button>
            </div>
          </div>
        </ModalV2>
      )}

      {showGenerate && (
        <ModalV2 open={showGenerate} title="Generate Forecast" onClose={() => setShowGenerate(false)}>
          <div className="space-y-4">
            <FormField label="Type">
              <select id="gen-type" className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="revenue">Revenue</option>
                <option value="expense">Expense</option>
              </select>
            </FormField>
            <FormField label="Fiscal Year">
              <input id="gen-fiscal-year" placeholder="YYYY" className="w-full px-3 py-2 border rounded-lg text-sm" />
            </FormField>
            <div className="flex justify-end gap-2 pt-4">
              <button onClick={() => setShowGenerate(false)} className="px-4 py-2 text-sm rounded-lg border" style={{ borderColor: "var(--color-border)" }}>Cancel</button>
              <button onClick={() => {
                const type = (document.getElementById("gen-type") as HTMLSelectElement)?.value || "revenue";
                const fiscalYear = (document.getElementById("gen-fiscal-year") as HTMLInputElement)?.value || "";
                generateMutation.mutate({ type, fiscalYear });
              }} className="px-4 py-2 text-sm rounded-lg text-white" style={{ backgroundColor: "#2F7D43" }}>Generate</button>
            </div>
          </div>
        </ModalV2>
      )}
    </div>
  );
}
