import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, type ResetPasswordForm } from "../lib/validation.js";
import { api } from "../lib/api.js";

export function ResetPasswordPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const form = useForm<ResetPasswordForm>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "", confirmPassword: "" } });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(data: ResetPasswordForm) {
    setError("");
    setIsLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password: data.password });
      setSuccess(true);
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Failed to reset password. The link may have expired.");
    } finally {
      setIsLoading(false);
    }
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
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Password Updated</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>
            Your password has been reset. All your devices have been signed out.
          </p>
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
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Invalid Link</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>
            This password reset link is missing a token. Please request a new one.
          </p>
          <Link to="/forgot-password" className="inline-block mt-6 btn-primary">
            Request a new link
          </Link>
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
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Set a New Password</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>
            Choose a strong password you have not used before
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {error && (
            <div className="text-sm p-3 rounded-lg" style={{ backgroundColor: "var(--color-danger-bg)", color: "var(--color-danger)" }}>{error}</div>
          )}

          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              {...form.register("password")}
              className="input"
              placeholder="Min 8 characters"
              style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
            />
            {form.formState.errors.password && (
              <p className="text-xs mt-1" style={{ color: "var(--color-danger)" }}>{form.formState.errors.password.message}</p>
            )}
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              Uppercase, lowercase, number, and special character required
            </p>
          </div>

          <div>
            <label className="label">Confirm Password</label>
            <input
              type="password"
              {...form.register("confirmPassword")}
              className="input"
              placeholder="Re-enter your password"
              style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
            />
            {form.formState.errors.confirmPassword && (
              <p className="text-xs mt-1" style={{ color: "var(--color-danger)" }}>{form.formState.errors.confirmPassword.message}</p>
            )}
          </div>

          <button type="submit" disabled={isLoading} className="w-full btn-primary py-2.5">
            {isLoading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="text-sm text-center mt-6" style={{ color: "var(--color-text-secondary)" }}>
          Remembered your password?{" "}
          <Link to="/login" style={{ color: "var(--color-brand)" }} className="font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
