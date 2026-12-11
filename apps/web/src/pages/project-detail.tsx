import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, TabbedLayout, ModalV2, EmptyState, ConfirmDialog } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { useState } from "react";
import { sumDecimal, subDecimal } from "../lib/money.js";

interface ProjectTask {
  id: string; name: string; description: string | null;
  status: string; priority: string; assignedTo: string | null;
  startDate: string | null; dueDate: string | null;
  estimatedHours: string; actualHours: string; completed: boolean;
}

interface ProjectExpense {
  id: string; date: string; category: string;
  description: string | null; amount: string;
  reference: string | null; referenceType: string | null;
}

interface Project {
  id: string; code: string; name: string; status: string;
  budget: string; spent: string; totalExpenses: string;
  progress: number; currency: string;
  startDate: string | null; dueDate: string | null;
  description: string | null; notes: string | null;
  tasks: ProjectTask[]; expenses: ProjectExpense[];
}

interface WorkOrder {
  id: string; number: string; productName: string;
  quantityPlanned: number; status: string;
  dueDate: string | null;
}

function fmt(n: string) {
  return Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
}

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ name: "", description: "", priority: "medium", assignedTo: "", startDate: "", dueDate: "", estimatedHours: "" });
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ date: "", category: "", description: "", amount: "", reference: "", referenceType: "" });
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  const { data: project, isLoading, error } = useQuery({
    queryKey: ["project", id],
    queryFn: async () => { const { data } = await api.get(`/projects/${id}`); return data.data as Project; },
    enabled: !!id,
  });

  const { data: workOrders = [], isLoading: woLoading } = useQuery({
    queryKey: ["project-work-orders", id],
    queryFn: async () => { const { data } = await api.get(`/work-orders?projectId=${id}`); return data.data as WorkOrder[]; },
    enabled: !!id,
  });

  const addTaskMutation = useMutation({
    mutationFn: async (d: typeof taskForm) => api.post(`/projects/${id}/tasks`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project", id] }); setShowTaskForm(false); setTaskForm({ name: "", description: "", priority: "medium", assignedTo: "", startDate: "", dueDate: "", estimatedHours: "" }); toast.success("Task added"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const addExpenseMutation = useMutation({
    mutationFn: async (d: typeof expenseForm) => api.post(`/projects/${id}/expenses`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project", id] }); setShowExpenseForm(false); setExpenseForm({ date: "", category: "", description: "", amount: "", reference: "", referenceType: "" }); toast.success("Expense added"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, data }: { taskId: string; data: Record<string, unknown> }) => api.put(`/projects/tasks/${taskId}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project", id] }); toast.success("Task updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: async (expenseId: string) => api.delete(`/projects/${id}/expenses/${expenseId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["project", id] }); setDeletingExpenseId(null); toast.success("Expense deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="page-container">
        <EmptyState title="Project not found" description="This project could not be loaded."
          action={<Link to="/projects" className="btn-primary">Back to Projects</Link>}
        />
      </div>
    );
  }

  const budgetPct = Number(project.budget) > 0 ? (Number(project.spent) / Number(project.budget) * 100).toFixed(1) : "0";

  const taskStatuses = ["backlog", "todo", "in_progress", "review", "done"];

  const taskColumns: ColumnDef<ProjectTask>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.name}</span> },
    { accessorKey: "priority", header: "Priority", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.priority}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => (
      <select
        className="input text-xs py-1 px-2 w-32"
        value={row.original.status}
        onChange={(e) => updateTaskMutation.mutate({ taskId: row.original.id, data: { status: e.target.value } })}
      >
        {taskStatuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
      </select>
    )},
    { accessorKey: "assignedTo", header: "Assignee", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.assignedTo || "—"}</span> },
    { accessorKey: "dueDate", header: "Due", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.dueDate || "—"}</span> },
    { accessorKey: "estimatedHours", header: "Est. Hours", cell: ({ row }) => <span className="text-sm font-mono">{row.original.estimatedHours}</span> },
  ];

  const expenseColumns: ColumnDef<ProjectExpense>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{row.original.date}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{row.original.category}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.description || "—"}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-muted)" }}>{row.original.reference || "—"}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-danger)" }}>{fmt(row.original.amount)}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <button className="text-xs text-danger-600 hover:underline" onClick={() => setDeletingExpenseId(row.original.id)}>Delete</button>
    )},
  ];

  const woColumns: ColumnDef<WorkOrder>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-medium text-brand-600">{row.original.number}</span> },
    { accessorKey: "productName", header: "Product", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.productName}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: "dueDate", header: "Due", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.dueDate || "—"}</span> },
  ];

  const totalExpenses = sumDecimal(project.expenses.map((e) => e.amount));
  const remaining = Math.max(0, Number(subDecimal(project.budget, totalExpenses)));

  return (
    <div className="page-container">
      <PageHeaderV2
        title={project.name} subtitle={`${project.code} · ${project.status}`}
        actions={<button className="btn-secondary" onClick={() => navigate("/projects")}>Back</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Budget</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text)" }}>{fmt(project.budget)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Spent</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-danger)" }}>{fmt(project.spent)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Remaining</p>
          <p className={`text-xl font-bold font-mono ${remaining > 0 ? "text-success-600" : "text-danger-600"}`}>{fmt(String(remaining))}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Budget Used</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-full h-2" style={{ backgroundColor: "var(--color-border)" }}>
              <div className="h-2 rounded-full" style={{ width: `${Math.min(100, Number(budgetPct))}%`, backgroundColor: Number(budgetPct) > 90 ? "var(--color-danger)" : "var(--color-brand)" }} />
            </div>
            <span className="text-sm font-mono font-bold" style={{ color: "var(--color-text)" }}>{budgetPct}%</span>
          </div>
        </div>
      </div>

      <TabbedLayout
        tabs={[
          { id: "tasks", label: "Tasks", badge: project.tasks.length, content: (
            <div className="card">
              <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Tasks</h3>
                <button className="btn-primary text-xs" onClick={() => setShowTaskForm(true)}>Add Task</button>
              </div>
              <AdvancedDataTable
                columns={taskColumns}
                data={project.tasks}
                isLoading={false}
                searchable
                pageSize={10}
                emptyTitle="No tasks"
                emptyDescription="Add a task to track project work."
              />
            </div>
          )},
          { id: "expenses", label: "Expenses", badge: project.expenses.length, content: (
            <div className="card">
              <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Expenses · {fmt(String(totalExpenses))}</h3>
                <button className="btn-primary text-xs" onClick={() => setShowExpenseForm(true)}>Add Expense</button>
              </div>
              <AdvancedDataTable
                columns={expenseColumns}
                data={project.expenses}
                isLoading={false}
                searchable
                pageSize={10}
                emptyTitle="No expenses"
                emptyDescription="Add expenses to track project costs."
              />
            </div>
          )},
          { id: "work-orders", label: "Work Orders", badge: workOrders.length, content: (
            <div className="card">
              <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Work Orders</h3>
              </div>
              <AdvancedDataTable
                columns={woColumns}
                data={workOrders}
                isLoading={woLoading}
                searchable={false}
                pageSize={10}
                emptyTitle="No work orders"
                emptyDescription="This project has no work orders yet."
              />
            </div>
          )},
        ]}
      />

      <ModalV2
        open={showTaskForm}
        onClose={() => setShowTaskForm(false)}
        title="Add Task"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowTaskForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => addTaskMutation.mutate(taskForm)} disabled={!taskForm.name}>Add</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Task Name</label>
            <input value={taskForm.name} onChange={(e) => setTaskForm((p) => ({ ...p, name: e.target.value }))} className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea value={taskForm.description} onChange={(e) => setTaskForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
          <div>
            <label className="label">Priority</label>
            <select value={taskForm.priority} onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))} className="input">
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="label">Assigned To</label>
            <input value={taskForm.assignedTo} onChange={(e) => setTaskForm((p) => ({ ...p, assignedTo: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Start Date</label>
            <input type="date" value={taskForm.startDate} onChange={(e) => setTaskForm((p) => ({ ...p, startDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Estimated Hours</label>
            <input value={taskForm.estimatedHours} onChange={(e) => setTaskForm((p) => ({ ...p, estimatedHours: e.target.value }))} className="input" />
          </div>
        </div>
      </ModalV2>

      <ModalV2
        open={showExpenseForm}
        onClose={() => setShowExpenseForm(false)}
        title="Add Expense"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowExpenseForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={() => addExpenseMutation.mutate(expenseForm)} disabled={!expenseForm.date || !expenseForm.category || !expenseForm.amount}>Add</button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Date</label>
            <input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Category</label>
            <select value={expenseForm.category} onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))} className="input">
              <option value="">Select...</option>
              <option value="labor">Labor</option>
              <option value="materials">Materials</option>
              <option value="equipment">Equipment</option>
              <option value="subcontractor">Subcontractor</option>
              <option value="travel">Travel</option>
              <option value="administrative">Administrative</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea value={expenseForm.description} onChange={(e) => setExpenseForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} />
          </div>
          <div className="col-span-2">
            <label className="label">Amount</label>
            <input value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} className="input" placeholder="0.00" />
          </div>
          <div>
            <label className="label">Reference Type</label>
            <select value={expenseForm.referenceType} onChange={(e) => setExpenseForm((p) => ({ ...p, referenceType: e.target.value }))} className="input">
              <option value="">None</option>
              <option value="bill">Bill</option>
              <option value="purchase_order">Purchase Order</option>
              <option value="journal">Journal Entry</option>
              <option value="receipt">Receipt</option>
            </select>
          </div>
          <div>
            <label className="label">Reference</label>
            <input value={expenseForm.reference} onChange={(e) => setExpenseForm((p) => ({ ...p, reference: e.target.value }))} className="input" placeholder="Ref number" />
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingExpenseId}
        onClose={() => setDeletingExpenseId(null)}
        title="Delete Expense"
        message="Are you sure you want to delete this expense?"
        onConfirm={() => { if (deletingExpenseId) deleteExpenseMutation.mutate(deletingExpenseId); }}
      />
    </div>
  );
}
