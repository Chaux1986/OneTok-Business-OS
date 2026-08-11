import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterForm } from "../lib/validation.js";
import { FormField } from "../components/form-field.js";
import { BirdOfParadise, KunduDrum, SepikBorder, DiamondEyePattern, ChevronSpear, WovenDivider, WoodGrain, TapaBorderStrip, FooterZigzag } from "../components/svg-assets.js";


export function RegisterPage() {
  const { user, register, isLoading } = useAuth();

  const form = useForm<RegisterForm>({ resolver: zodResolver(registerSchema), defaultValues: { companyName: "", email: "", firstName: "", lastName: "", password: "" } });
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(data: RegisterForm) {
    setError("");
    try {
      await register({
        companyName: data.companyName,
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName || undefined,
      });
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Registration failed");
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[1500px] h-[900px] flex shadow-[0_20px_60px_rgba(0,0,0,0.12)] rounded-[28px] overflow-hidden bg-white">
          {/* ===== LEFT PANEL (33%) ===== */}
          <div className="w-[33%] relative bg-[#1A0E0A] flex flex-col items-center justify-center overflow-hidden">
            <div className="absolute inset-0 opacity-[0.04]">
              <WoodGrain className="w-full h-full" />
            </div>
            <div className="absolute inset-0 opacity-[0.06]">
              <DiamondEyePattern className="w-full h-full" />
            </div>
            <div className="absolute top-0 left-0 w-12 h-full opacity-[0.12] overflow-hidden">
              <svg width="100%" height="100%">
                <defs>
                  <pattern id="reg-left-tribal" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 48 24 L 24 48 L 0 24 Z" fill="none" stroke="#8B1A1A" strokeWidth="1" />
                    <path d="M 24 8 L 40 24 L 24 40 L 8 24 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" opacity="0.6" />
                    <circle cx="24" cy="24" r="3" fill="#8B1A1A" opacity="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#reg-left-tribal)" />
              </svg>
            </div>
            <div className="absolute top-0 right-0 w-12 h-full opacity-[0.12] overflow-hidden">
              <svg width="100%" height="100%">
                <defs>
                  <pattern id="reg-right-tribal" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 48 24 L 24 48 L 0 24 Z" fill="none" stroke="#8B1A1A" strokeWidth="1" />
                    <path d="M 24 8 L 40 24 L 24 40 L 8 24 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" opacity="0.6" />
                    <circle cx="24" cy="24" r="3" fill="#8B1A1A" opacity="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#reg-right-tribal)" />
              </svg>
            </div>
            <div className="absolute top-0 left-0 right-0 z-10">
              <SepikBorder className="w-full h-9" />
            </div>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,169,52,0.06)_0%,transparent_70%)]" />

            <div className="relative z-10 flex flex-col items-center text-center px-8">
              <BirdOfParadise className="w-[248px] h-[240px] drop-shadow-[0_0_50px_rgba(212,169,52,0.2)]" />
              <div className="h-8" />
              <h1 className="text-[56px] font-bold text-[#D4A934] tracking-[0.12em] leading-none" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>WANTOK</h1>
              <h2 className="text-[40px] font-bold text-[#8B1A1A] tracking-[0.18em] leading-none mt-1" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>LEDGER</h2>
              <p className="text-[15px] text-white/70 mt-5 tracking-[0.04em] font-light">Wantok Technologies Ltd</p>
              <div className="flex items-center gap-4 my-8">
                <div className="w-10 h-px bg-[#D4A934]/30" />
                <WovenDivider className="w-5 h-5 text-[#D4A934]/50" />
                <div className="w-10 h-px bg-[#D4A934]/30" />
              </div>
              <div className="text-[15px] leading-relaxed">
                <p className="text-white/60">Set up your company.</p>
                <p className="text-white/70 font-medium">Start your journey.</p>
                <p className="text-[#D4A934] font-medium mt-1">Join us today.</p>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 z-10">
              <SepikBorder className="w-full h-9 transform rotate-180" />
            </div>
          </div>

          {/* ===== RIGHT PANEL (67%) ===== */}
          <div className="w-[67%] bg-[#FAF6F0] relative flex items-center justify-center overflow-hidden">
            <div className="absolute top-0 right-0 w-72 h-56 opacity-[0.04] overflow-hidden">
              <svg width="100%" height="100%">
                <defs>
                  <pattern id="reg-watermark" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
                    <path d="M30 5 L55 30 L30 55 L5 30 Z" fill="none" stroke="#8B1A1A" strokeWidth="1" />
                    <path d="M30 14 L46 30 L30 46 L14 30 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#reg-watermark)" />
              </svg>
            </div>

            <div className="w-full max-w-[520px] px-8 relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-[60px] h-[60px] rounded-full bg-white flex items-center justify-center shadow-[0_4px_15px_rgba(0,0,0,0.06)] flex-shrink-0">
                  <KunduDrum className="w-[24px] h-[44px]" />
                </div>
                <div>
                  <h1 className="text-[38px] font-bold text-[#1A1A1A] tracking-tight leading-tight" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
                    Create Your Company
                  </h1>
                  <p className="text-[15px] text-[#666] mt-0.5">
                    Get started with Wantok Ledger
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

              <form onSubmit={form.handleSubmit(onSubmit)}>
                <FormField label="Company Name" error={form.formState.errors.companyName} className="mb-4">
                  <div className="relative">
                    <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#999]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
                    </svg>
                    <input
                      type="text"
                      {...form.register("companyName")}
                      placeholder="Your Company Ltd"
                      style={{ height: "50px" }}
                      className="w-full pl-[44px] pr-4 bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                    />
                  </div>
                </FormField>

                <FormField label="Email" error={form.formState.errors.email} className="mb-4">
                  <div className="relative">
                    <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#999]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                    </svg>
                    <input
                      type="email"
                      {...form.register("email")}
                      placeholder="you@company.pg"
                      style={{ height: "50px" }}
                      className="w-full pl-[44px] pr-4 bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                    />
                  </div>
                </FormField>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <FormField label="First Name" error={form.formState.errors.firstName}>
                    <input
                      type="text"
                      {...form.register("firstName")}
                      placeholder="First"
                      style={{ height: "50px" }}
                      className="w-full px-4 bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                    />
                  </FormField>
                  <FormField label="Last Name" error={form.formState.errors.lastName}>
                    <input
                      type="text"
                      {...form.register("lastName")}
                      placeholder="Last"
                      style={{ height: "50px" }}
                      className="w-full px-4 bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                    />
                  </FormField>
                </div>

                <FormField label="Password" error={form.formState.errors.password} className="mb-5">
                  <div className="relative">
                    <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#999]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <input
                      type="password"
                      {...form.register("password")}
                      placeholder="Min 8 characters"
                      style={{ height: "50px" }}
                      className="w-full pl-[44px] pr-4 bg-white border border-[#D0D0D0] rounded-[9px] text-[14px] text-[#1A1A1A] placeholder-[#AAA] outline-none transition-all focus:border-[#D4A934] focus:shadow-[0_0_0_3px_rgba(212,169,52,0.12)]"
                    />
                  </div>
                </FormField>

                <button
                  type="submit"
                  disabled={isLoading}
                  style={{ height: "50px" }}
                  className="w-full bg-[#2E7D32] text-white rounded-[9px] font-semibold text-[15px] hover:bg-[#256A28] active:bg-[#1B5E20] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Creating account...
                    </span>
                  ) : "Create account"}
                </button>
              </form>

              <div className="flex items-center gap-4 my-5">
                <div className="flex-1 h-px bg-[#D0D0D0]/60" />
                <span className="text-[13px] text-[#999] font-medium">or</span>
                <div className="flex-1 h-px bg-[#D0D0D0]/60" />
              </div>

              <p className="text-[14px] text-center text-[#666]">
                Already have an account?{" "}
                <Link to="/login" className="text-[#2E7D32] hover:text-[#256A28] font-semibold transition-colors">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ===== FOOTER ===== */}
      <div className="bg-[#1A0E0A] relative overflow-hidden" style={{ height: "70px" }}>
        <div className="absolute top-0 left-0 right-0 z-10">
          <TapaBorderStrip className="w-full h-6" />
        </div>
        <div className="absolute inset-0 opacity-[0.06]">
          <ChevronSpear className="w-full h-full" />
        </div>
        <div className="absolute inset-0 opacity-[0.05]">
          <FooterZigzag className="w-full h-full" />
        </div>
        <div className="absolute inset-0 opacity-[0.04]">
          <DiamondEyePattern className="w-full h-full" />
        </div>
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
