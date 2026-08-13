import { useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../contexts/auth-context.js";
import { toast } from "react-hot-toast";

export function AcceptInvitePage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [form, setForm] = useState({ password: "", firstName: "", lastName: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await api.post("/users/accept-invite", {
        token,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName || undefined,
      });
      setSuccess(true);
      toast.success("Account created successfully");
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Failed to accept invitation");
      toast.error("Failed to accept invitation");
    } finally {
      setIsLoading(false);
    }
  }

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="w-full max-w-md rounded-2xl shadow-lg p-8 text-center" style={{ backgroundColor: "var(--color-card)" }}>
          <div className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: "var(--color-surface)" }}>
            <svg className="w-6 h-6" style={{ color: "var(--color-success)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Account Created</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>Your account has been set up successfully.</p>
          <Link to="/login" className="inline-block mt-6 btn-primary">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="w-full max-w-md rounded-2xl shadow-lg p-8 text-center" style={{ backgroundColor: "var(--color-card)" }}>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Invalid Invitation</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>
            This invitation link is missing a token. Please ask an administrator to invite you again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--color-bg)" }}>
      <div className="w-full max-w-md rounded-2xl shadow-lg p-8" style={{ backgroundColor: "var(--color-card)" }}>
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--color-brand-bg)" }}>
              <svg className="w-5 h-5" style={{ color: "var(--color-brand)" }} viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 2 L18 10 L10 18 L2 10 Z" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight" style={{ color: "var(--color-text)" }}>ONETOK LEDGER</span>
          </div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Accept Invitation</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>Set up your password to get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="text-sm p-3 rounded-lg" style={{ backgroundColor: "var(--color-danger-bg)", color: "var(--color-danger)" }}>{error}</div>
          )}

          <div>
            <label className="label">First Name</label>
            <input
              type="text"
              value={form.firstName}
              onChange={(e) => updateField("firstName", e.target.value)}
              required
              className="input"
              style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
            />
          </div>

          <div>
            <label className="label">Last Name</label>
            <input
              type="text"
              value={form.lastName}
              onChange={(e) => updateField("lastName", e.target.value)}
              className="input"
              style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
            />
          </div>

          <div>
            <label className="label">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              required
              minLength={8}
              className="input"
              style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
            />
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              Min 8 characters with uppercase, lowercase, number, and special character
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary py-2.5"
          >
            {isLoading ? "Setting up..." : "Create Account"}
          </button>
        </form>

        <p className="text-sm text-center mt-6" style={{ color: "var(--color-text-secondary)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--color-brand)" }} className="font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
