import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";

interface Lead {
  id: string; title: string; value: number; currency: string; source: string | null;
  assignedTo: string | null; expectedCloseDate: string | null; pipelineStageId: string | null;
}

interface Stage { id: string; name: string; color: string; sortOrder: number; leads: Lead[]; }

interface Pipeline { id: string; name: string; stages: Stage[]; }

export function PipelinePage() {
  const queryClient = useQueryClient();
  const [draggedLead, setDraggedLead] = useState<string | null>(null);

  const { data: pipelines = [], isLoading } = useQuery({
    queryKey: ["pipelines"],
    queryFn: async () => { const { data } = await api.get("/pipelines"); return data.data as Pipeline[]; },
  });

  const moveMutation = useMutation({
    mutationFn: async ({ leadId, stageId }: { leadId: string; stageId: string }) =>
      api.post(`/pipelines/${pipelines[0]?.id}/move-lead`, { leadId, stageId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pipelines"] }); toast.success("Lead moved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const pipeline = pipelines[0];

  function handleDragStart(leadId: string) { setDraggedLead(leadId); }

  function handleDrop(stageId: string) {
    if (draggedLead) { moveMutation.mutate({ leadId: draggedLead, stageId }); setDraggedLead(null); }
  }

  const totalValue = pipeline?.stages.reduce((sum, s) =>
    sum + s.leads.reduce((s2, l) => s2 + l.value, 0), 0) ?? 0;

  return (
    <div className="page-container">
      <PageHeaderV2 title="Sales Pipeline" subtitle={pipeline ? `${pipeline.name} · ${totalValue.toLocaleString()} PGK` : "No pipeline configured"} />

      {isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : !pipeline ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-medium" style={{ color: "var(--color-text)" }}>No pipeline yet</p>
          <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>Create a pipeline to start tracking deals through stages.</p>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: "calc(100vh - 220px)" }}>
          {pipeline.stages.map((stage) => (
            <div
              key={stage.id}
              className="flex-shrink-0 w-72 rounded-xl border"
              style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stage.id)}
            >
              <div className="flex items-center justify-between px-3 py-2.5 border-b" style={{ borderColor: "var(--color-border)" }}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: stage.color }} />
                  <span className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{stage.name}</span>
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full" style={{ backgroundColor: `${stage.color}15`, color: stage.color }}>{stage.leads.length}</span>
              </div>

              <div className="p-2 space-y-2 overflow-y-auto" style={{ maxHeight: "calc(100vh - 290px)" }}>
                {stage.leads.length === 0 ? (
                  <div className="text-xs text-center py-6" style={{ color: "var(--color-text-muted)" }}>No leads</div>
                ) : (
                  stage.leads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={() => handleDragStart(lead.id)}
                      className="p-3 rounded-lg border cursor-grab active:cursor-grabbing transition-shadow hover:shadow-sm"
                      style={{ backgroundColor: "var(--color-bg)", borderColor: "var(--color-border)" }}
                    >
                      <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{lead.title}</p>
                      {lead.value > 0 && (
                        <p className="text-sm font-mono font-semibold mt-1" style={{ color: "var(--color-text-secondary)" }}>
                          {lead.value.toLocaleString()} {lead.currency}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        {lead.source && (
                          <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-secondary)" }}>
                            {lead.source}
                          </span>
                        )}
                        {lead.assignedTo && (
                          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                            {lead.assignedTo}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
