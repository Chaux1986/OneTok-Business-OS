import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, type ForgotPasswordForm } from "../lib/validation.js";
import { api } from "../lib/api.js";

export function ForgotPasswordPage() {
  const { user } = useAuth();
  const form = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(data: ForgotPasswordForm) {
    setError("");
    setIsLoading(true);
    try {
      await api.post("/auth/forgot-password", { email: data.email });
      setSubmitted(true);
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="w-full max-w-md rounded-2xl shadow-lg p-8 text-center" style={{ backgroundColor: "var(--color-card)" }}>
          <div className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center" style={{ backgroundColor: "var(--color-surface)" }}>
            <svg className="w-6 h-6" style={{ color: "var(--color-brand)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
            </svg>
          </div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Check your email</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>
            If an account exists for that email, a password reset link has been sent. The link expires in 1 hour.
          </p>
          <Link to="/login" className="inline-block mt-6 btn-primary">
            Back to login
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
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text)" }}>Forgot Password</h1>
          <p className="text-sm mt-2" style={{ color: "var(--color-text-secondary)" }}>
            Enter your email and we will send you a reset link
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {error && (
            <div className="text-sm p-3 rounded-lg" style={{ backgroundColor: "var(--color-danger-bg)", color: "var(--color-danger)" }}>{error}</div>
          )}

          <div>
            <label className="label">Email</label>
            <input
              type="email"
              {...form.register("email")}
              className="input"
              placeholder="you@company.pg"
              style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
            />
            {form.formState.errors.email && (
              <p className="text-xs mt-1" style={{ color: "var(--color-danger)" }}>{form.formState.errors.email.message}</p>
            )}
          </div>

          <button type="submit" disabled={isLoading} className="w-full btn-primary py-2.5">
            {isLoading ? "Sending..." : "Send Reset Link"}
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
