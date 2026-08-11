import { useState, useRef, type ChangeEvent, type DragEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";

const ENTITIES = ["customers", "products", "accounts"] as const;

const HEADERS: Record<string, string[]> = {
  customers: ["name", "email", "phone", "taxId", "website", "notes"],
  products: ["name", "sku", "description", "price", "cost", "taxRate"],
  accounts: ["code", "name", "type", "description", "normalBalance", "isActive"],
};

const LABELS: Record<string, string> = {
  customers: "Customers",
  products: "Products",
  accounts: "Accounts",
};

export function ImportPage() {
  const [entity, setEntity] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string[][] | null>(null);
  const [result, setResult] = useState<{ imported: number; errors: Array<{ row: number; message: string }> } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file || !entity) throw new Error("No file or entity selected");
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post(`/import/${entity}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data.data as { imported: number; errors: Array<{ row: number; message: string }> };
    },
    onSuccess: (d) => {
      setResult(d);
      toast.success(`Import complete: ${d.imported} rows imported`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function selectEntity(e: string) {
    setEntity(e);
    setFile(null);
    setPreview(null);
    setResult(null);
  }

  function readFile(f: File) {
    if (!f.name.endsWith(".csv")) {
      toast.error("Please select a CSV file");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n").filter((l) => l.trim());
      const rows = lines.slice(0, 5).map((line) =>
        line.split(",").map((cell) => cell.trim())
      );
      setPreview(rows);
    };
    reader.readAsText(f.slice(0, 1024 * 50));
    setFile(f);
    setResult(null);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) readFile(f);
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) readFile(f);
  }

  function downloadTemplate() {
    if (!entity) return;
    const csv = HEADERS[entity].join(",");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entity}-template.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleBack() {
    setEntity(null);
    setFile(null);
    setPreview(null);
    setResult(null);
  }

  const isUploading = uploadMutation.isPending;

  if (!entity) {
    return (
      <div className="page-container">
        <PageHeaderV2 title="Import Data" subtitle="Select what you want to import" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 max-w-4xl mx-auto">
          {ENTITIES.map((e) => (
            <button
              key={e}
              onClick={() => selectEntity(e)}
              className="card-hover p-8 text-left flex flex-col items-center gap-4 cursor-pointer"
            >
              <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ backgroundColor: "var(--color-surface-hover)" }}>
                {e === "customers" ? (
                  <svg className="w-8 h-8" style={{ color: "var(--color-text-secondary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                ) : e === "products" ? (
                  <svg className="w-8 h-8" style={{ color: "var(--color-text-secondary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                  </svg>
                ) : (
                  <svg className="w-8 h-8" style={{ color: "var(--color-text-secondary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                  </svg>
                )}
              </div>
              <span className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>{LABELS[e]}</span>
              <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Import {LABELS[e].toLowerCase()} from CSV</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="page-container">
        <PageHeaderV2
          title="Import Results"
          subtitle={`${LABELS[entity]} import completed`}
          actions={<button className="btn-secondary" onClick={handleBack}>Import Another</button>}
        />
        <div className="max-w-2xl mx-auto mt-8 space-y-6">
          <div className="card p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-green-100 dark:bg-green-900/30">
              <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{result.imported} rows imported</p>
              {result.errors.length > 0 && (
                <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>{result.errors.length} error{result.errors.length !== 1 ? "s" : ""}</p>
              )}
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Errors</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((err, i) => (
                      <tr key={i}>
                        <td><span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{err.row}</span></td>
                        <td><span className="text-sm" style={{ color: "var(--color-text)" }}>{err.message}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title={`Import ${LABELS[entity]}`}
        subtitle="Upload a CSV file to import data"
        actions={<button className="btn-secondary" onClick={handleBack}>Back</button>}
      />

      <div className="max-w-2xl mx-auto mt-8 space-y-6">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Download Template</h3>
              <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>Get a CSV template with the correct headers</p>
            </div>
            <button className="btn-secondary" onClick={downloadTemplate}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              Download
            </button>
          </div>
        </div>

        <div
          className="card p-12 text-center cursor-pointer transition-all duration-200"
          style={{
            borderStyle: "dashed",
            borderWidth: 2,
            borderColor: isDragOver ? "var(--color-text-secondary)" : "var(--color-border)",
            backgroundColor: isDragOver ? "var(--color-surface-hover)" : "var(--color-card)",
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <svg className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--color-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
            {file ? file.name : "Drop CSV file here or click to select"}
          </p>
          <p className="text-xs mt-2" style={{ color: "var(--color-text-muted)" }}>
            {file ? `${(file.size / 1024).toFixed(1)} KB` : "Only .csv files are accepted"}
          </p>
        </div>

        {preview && preview.length > 0 && (
          <div className="card overflow-hidden">
            <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Preview</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Showing first {preview.length} rows</p>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    {preview[0].map((header, i) => (
                      <th key={i}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(1).map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci}>
                          <span className="text-sm" style={{ color: "var(--color-text)" }}>{cell}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {file && (
          <div className="flex justify-end">
            <button
              className="btn-primary"
              onClick={() => uploadMutation.mutate()}
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Uploading...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                  Upload & Import
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
