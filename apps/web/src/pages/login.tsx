import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginForm } from "../lib/validation.js";
import { FormField } from "../components/form-field.js";
import { BirdOfParadise, KunduDrum, SepikBorder, DiamondEyePattern, ChevronSpear, WovenDivider, WoodGrain, TapaBorderStrip, FooterZigzag } from "../components/svg-assets.js";


export function LoginPage() {
  const { user, login, verify2fa, isLoading, isLoading2fa } = useAuth();
  const form = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [twoFactor, setTwoFactor] = useState<{ tempToken: string; email: string } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(data: LoginForm) {
    setError("");
    try {
      const result = await login(data.email, data.password) as any;
      if (result?.requiresTwoFactor) {
        setTwoFactor({ tempToken: result.tempToken, email: data.email });
      }
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Login failed");
    }
  }

  async function handleTwoFactorSubmit() {
    if (!twoFactor) return;
    setError("");
    try {
      await verify2fa(twoFactor.tempToken, twoFactorCode);
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Verification failed");
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[1500px] h-[900px] flex shadow-[0_20px_60px_rgba(0,0,0,0.12)] rounded-[28px] overflow-hidden bg-white">
          {/* ===== LEFT PANEL (~33%) ===== */}
          <div className="w-[33%] relative bg-[#1A0E0A] flex flex-col items-center justify-center overflow-hidden">
            {/* Wood grain base */}
            <div className="absolute inset-0 opacity-[0.04]">
              <WoodGrain className="w-full h-full" />
            </div>

            {/* Diamond Eye pattern — very subtle across whole panel */}
            <div className="absolute inset-0 opacity-[0.06]">
              <DiamondEyePattern className="w-full h-full" />
            </div>

            {/* Tribal pattern border — left edge */}
            <div className="absolute top-0 left-0 w-12 h-full opacity-[0.12] overflow-hidden">
              <svg width="100%" height="100%">
                <defs>
                  <pattern id="left-tribal" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 48 24 L 24 48 L 0 24 Z" fill="none" stroke="#8B1A1A" strokeWidth="1" />
                    <path d="M 24 8 L 40 24 L 24 40 L 8 24 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" opacity="0.6" />
                    <circle cx="24" cy="24" r="3" fill="#8B1A1A" opacity="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#left-tribal)" />
              </svg>
            </div>

            {/* Tribal pattern border — right edge */}
            <div className="absolute top-0 right-0 w-12 h-full opacity-[0.12] overflow-hidden">
              <svg width="100%" height="100%">
                <defs>
                  <pattern id="right-tribal" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 48 24 L 24 48 L 0 24 Z" fill="none" stroke="#8B1A1A" strokeWidth="1" />
                    <path d="M 24 8 L 40 24 L 24 40 L 8 24 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" opacity="0.6" />
                    <circle cx="24" cy="24" r="3" fill="#8B1A1A" opacity="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#right-tribal)" />
              </svg>
            </div>

            {/* Sepik borders */}
            <div className="absolute top-0 left-0 right-0 z-10">
              <SepikBorder className="w-full h-9" />
            </div>

            {/* Warm radial glow */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,169,52,0.06)_0%,transparent_70%)]" />

            {/* Content */}
            <div className="relative z-10 flex flex-col items-center text-center px-8">
              {/* Bird of Paradise facing left */}
              <BirdOfParadise className="w-[248px] h-[240px] drop-shadow-[0_0_50px_rgba(212,169,52,0.2)]" />

              <div className="h-8" />

              {/* WANTOK — golden yellow #D4A934, serif, large */}
              <h1 className="text-[56px] font-bold text-[#D4A934] tracking-[0.12em] leading-none" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
                WANTOK
              </h1>

              {/* LEDGER — deep red/maroon #8B1A1A */}
              <h2 className="text-[40px] font-bold text-[#8B1A1A] tracking-[0.18em] leading-none mt-1" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
                LEDGER
              </h2>

              <p className="text-[15px] text-white/70 mt-5 tracking-[0.04em] font-light">
                Wantok Technologies Ltd
              </p>

              {/* Gold diamond divider */}
              <div className="flex items-center gap-4 my-8">
                <div className="w-10 h-px bg-[#D4A934]/30" />
                <WovenDivider className="w-5 h-5 text-[#D4A934]/50" />
                <div className="w-10 h-px bg-[#D4A934]/30" />
              </div>

              <div className="text-[15px] leading-relaxed">
                <p className="text-white/60">Built for Papua New Guineans.</p>
                <p className="text-[#D4A934] font-medium mt-1">By Papua New Guineans.</p>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 z-10">
              <SepikBorder className="w-full h-9 transform rotate-180" />
            </div>
          </div>

          {/* ===== RIGHT PANEL (~67%) ===== */}
          <div className="w-[67%] bg-[#FAF6F0] relative flex items-center justify-center overflow-hidden">
            {/* Language selector — top right */}
            <div className="absolute top-6 right-6 z-20">
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#D0D0D0]/50 text-sm text-[#1A1A1A] cursor-pointer hover:bg-white transition-colors shadow-sm">
                <svg className="w-[18px] h-[13px] rounded-sm" viewBox="0 0 24 16" fill="none">
                  <rect x="2" y="2" width="20" height="12" rx="1" fill="#2E7D32" />
                  <path d="M12 2v12" stroke="#D4A934" strokeWidth="2" />
                  <circle cx="12" cy="8" r="3.5" fill="#D4A934" />
                </svg>
                <span className="font-medium text-[13px]">English (PNG)</span>
                <svg className="w-3 h-3 text-[#666]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            {/* Subtle tribal watermark — top right */}
            <div className="absolute top-0 right-0 w-72 h-56 opacity-[0.04] overflow-hidden">
              <svg width="100%" height="100%">
                <defs>
                  <pattern id="watermark" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
                    <path d="M30 5 L55 30 L30 55 L5 30 Z" fill="none" stroke="#8B1A1A" strokeWidth="1" />
                    <path d="M30 14 L46 30 L30 46 L14 30 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#watermark)" />
              </svg>
            </div>

            {/* Login form container — ~520px wide */}
            <div className="w-full max-w-[520px] px-8 relative z-10">
              {/* Kundu drum icon + Welcome Back */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-[60px] h-[60px] rounded-full bg-white flex items-center justify-center shadow-[0_4px_15px_rgba(0,0,0,0.06)] flex-shrink-0">
                  <KunduDrum className="w-[24px] h-[44px]" />
                </div>
                <div>
                  <h1 className="text-[38px] font-bold text-[#1A1A1A] tracking-tight leading-tight" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
                    Welcome Back
                  </h1>
                  <p className="text-[15px] text-[#666] mt-0.5">
                    Sign in to access your Wantok Ledger account.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 mb-8">
                <div className="flex-1 h-px bg-[#D0D0D0]/60" />
                <WovenDivider className="w-[12px] h-[12px] text-[#D4A934]/40" />
                <div className="flex-1 h-px bg-[#D0D0D0]/60" />
              </div>

              {error && (
                <div className="mb-5 bg-red-50 border border-red-200 text-red-700 text-sm p-3.5 rounded-[9px]">
                  {error}
                </div>
              )}

              {twoFactor ? (
                <div>
                  <p className="text-sm mb-2" style={{ color: "var(--color-text-secondary)" }}>
                    Enter the verification code from your authenticator app for <strong>{twoFactor.email}</strong>.
                  </p>
                  <div className="mb-4">
                    <label className="label">Authentication Code</label>
                    <input
                      type="text"
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      style={{ height: "50px", fontSize: "24px", letterSpacing: "8px", textAlign: "center" }}
                      className="w-full bg-white border border-[#D0D0D0] rounded-[9px] font-mono outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                      maxLength={6}
                      autoFocus
                    />
                  </div>
                  <button
                    onClick={handleTwoFactorSubmit}
                    disabled={twoFactorCode.length !== 6 || isLoading2fa}
                    style={{ height: "50px" }}
                    className="w-full bg-[#2E7D32] text-white rounded-[9px] font-semibold text-[15px] hover:bg-[#256A28] active:bg-[#1B5E20] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                  >
                    {isLoading2fa ? "Verifying..." : "Verify Code"}
                  </button>
                  <button
                    onClick={() => { setTwoFactor(null); setTwoFactorCode(""); setError(""); }}
                    className="w-full text-center text-sm mt-3"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Back to login
                  </button>
                </div>
              ) : (
                <form onSubmit={form.handleSubmit(onSubmit)}>
                  {/* Username or Email */}
                  <FormField label="Username or Email" error={form.formState.errors.email} className="mb-5">
                    <div className="relative">
                      <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#999]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                      <input
                        type="email"
                        {...form.register("email")}
                        placeholder="Enter your username or email"
                        style={{ height: "50px" }}
                        className="w-full pl-[44px] pr-4 bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                      />
                    </div>
                  </FormField>

                  {/* Password */}
                  <FormField label="Password" error={form.formState.errors.password} className="mb-6">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[14px] font-semibold text-[#1A1A1A]">Password</label>
                      <Link to="/forgot-password" className="text-[13px] font-medium text-[#D4A934] hover:text-[#B8860B] transition-colors">
                        Forgot Password?
                      </Link>
                    </div>
                    <div className="relative">
                      <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#999]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                      </svg>
                      <input
                        type={showPassword ? "text" : "password"}
                        {...form.register("password")}
                        placeholder="Enter your password"
                        style={{ height: "50px" }}
                        className="w-full pl-[44px] pr-[44px] bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#666] transition-colors"
                      >
                        {showPassword ? (
                          <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                          </svg>
                        ) : (
                          <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </FormField>

                  {/* Remember Me + Login Button */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRemember(!remember)}
                        className={`w-[18px] h-[18px] rounded-[4px] flex items-center justify-center transition-colors flex-shrink-0 ${
                          remember ? "bg-[#2E7D32] border-[#2E7D32]" : "border border-[#D0D0D0] bg-white"
                        }`}
                      >
                        {remember && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>
                      <span className="text-[14px] text-[#1A1A1A]">Remember me</span>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      style={{ height: "50px" }}
                      className="w-[200px] bg-[#2E7D32] text-white rounded-[9px] font-semibold text-[15px] hover:bg-[#256A28] active:bg-[#1B5E20] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                    >
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Logging in...
                        </span>
                      ) : (
                        <>
                          Login
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                          </svg>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* OR divider */}
              <div className="flex items-center gap-4 mb-5">
                <div className="flex-1 h-px bg-[#D0D0D0]/60" />
                <span className="text-[13px] text-[#999] font-medium">or</span>
                <div className="flex-1 h-px bg-[#D0D0D0]/60" />
              </div>

              {/* SSO button */}
              <button
                type="button"
                disabled
                style={{ height: "50px" }}
                className="w-full bg-white text-[#666] rounded-[9px] text-[14px] font-medium border border-[#D0D0D0] opacity-60 cursor-not-allowed flex items-center justify-center gap-3"
              >
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
                Login with SSO
                <span className="text-[12px] text-[#999]">(Coming Soon)</span>
              </button>

              {/* Security notice */}
              <div className="mt-6 flex items-start gap-2.5">
                <svg className="w-[18px] h-[18px] text-[#2E7D32] flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
                <p className="text-[13px] text-[#666] leading-relaxed">
                  Your data is safe with us. All data is encrypted and securely stored.
                </p>
              </div>

              {/* Register link */}
              <p className="text-[14px] text-center text-[#666] mt-6">
                Don't have an account?{" "}
                <Link to="/register" className="text-[#2E7D32] hover:text-[#256A28] font-semibold transition-colors">
                  Register
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ===== FOOTER ===== */}
      <div className="bg-[#1A0E0A] relative overflow-hidden" style={{ height: "70px" }}>
        {/* Top tapa border strip */}
        <div className="absolute top-0 left-0 right-0 z-10">
          <TapaBorderStrip className="w-full h-6" />
        </div>

        {/* Chevron Spear pattern */}
        <div className="absolute inset-0 opacity-[0.06]">
          <ChevronSpear className="w-full h-full" />
        </div>

        {/* Zigzag pattern */}
        <div className="absolute inset-0 opacity-[0.05]">
          <FooterZigzag className="w-full h-full" />
        </div>

        {/* Diamond Eye overlay */}
        <div className="absolute inset-0 opacity-[0.04]">
          <DiamondEyePattern className="w-full h-full" />
        </div>

        {/* Center badge — dark green */}
        <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 z-20">
          <div className="flex items-center gap-3 bg-[#1B3D2F] px-5 py-2 rounded-[6px] shadow-[0_4px_15px_rgba(0,0,0,0.3)]">
            <KunduDrum className="w-[18px] h-[32px]" />
            <div>
              <p className="text-[14px] font-semibold text-[#D4A934] leading-tight tracking-[0.02em]">
                Strongim Bisnis. Strongim Kantri.
              </p>
              <p className="text-[11px] text-white/70 leading-tight mt-0.5">
                Stronger Business. Stronger Country.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
