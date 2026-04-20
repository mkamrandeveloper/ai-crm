"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bot, Eye, EyeOff, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", orgName: "" });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError("");
    const result = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    if (result?.error) { setError("Invalid email or password"); setLoading(false); }
    else router.push("/dashboard");
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError("");
    try {
      const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!data.success) { setError(data.error || "Registration failed"); setLoading(false); return; }
      const loginResult = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
      if (loginResult?.error) { setError("Account created — please log in"); setIsLogin(true); }
      else router.push("/dashboard");
    } catch { setError("Network error"); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#050714] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Floating orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grid' width='40' height='40' patternUnits='userSpaceOnUse'%3E%3Cpath d='M 40 0 L 0 0 0 40' fill='none' stroke='white' stroke-width='0.5'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100%25' height='100%25' fill='url(%23grid)'/%3E%3C/svg%3E\")" }} />

      <div className="w-full max-w-md relative z-10">
        {/* Logo section */}
        <div className="text-center mb-8 animate-slide-up">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 mb-5 shadow-glow-indigo">
            <Bot className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">LeadFlow CRM</h1>
          <p className="text-slate-500 mt-2 flex items-center justify-center gap-1.5 text-sm">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            AI-powered lead generation platform
          </p>
        </div>

        {/* Login card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[rgba(14,18,40,0.7)] backdrop-blur-2xl shadow-2xl p-8 animate-slide-up delay-2" style={{ boxShadow: "0 8px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)" }}>
          {/* Tab switcher */}
          <div className="flex rounded-xl bg-white/[0.04] border border-white/[0.06] p-1 mb-7">
            {["Login", "Sign Up"].map((tab, i) => (
              <button key={tab} onClick={() => { setIsLogin(i === 0); setError(""); }}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${(i === 0) === isLogin ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-glow" : "text-slate-500 hover:text-slate-300"}`}>
                {tab}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}

          {/* Form */}
          <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-4">
            {!isLogin && (
              <>
                <div className="space-y-2"><Label className="text-slate-300 text-sm">Your Name</Label><Input placeholder="Jane Smith" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="space-y-2"><Label className="text-slate-300 text-sm">Organization Name</Label><Input placeholder="Acme Agency" value={form.orgName} onChange={(e) => setForm({ ...form, orgName: e.target.value })} required /></div>
              </>
            )}
            <div className="space-y-2"><Label className="text-slate-300 text-sm">Email</Label><Input type="email" placeholder="you@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="space-y-2">
              <Label className="text-slate-300 text-sm">Password</Label>
              <div className="relative">
                <Input type={showPw ? "text" : "password"} placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required className="pr-10" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full h-11 mt-2" disabled={loading}>{loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}</Button>
          </form>

          {/* Demo accounts */}
          {isLogin && (
            <div className="mt-5 p-4 rounded-xl bg-indigo-500/[0.06] border border-indigo-500/15 text-xs text-slate-400">
              <strong className="text-indigo-300">Demo accounts:</strong><br />
              <span className="text-slate-500">admin@growthagency.com / password123</span><br />
              <span className="text-slate-500">admin@realestatepro.com / password123</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-slate-700 mt-6 animate-slide-up delay-4">
          Secured with enterprise-grade encryption
        </p>
      </div>
    </div>
  );
}
