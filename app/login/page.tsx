"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bot, Eye, EyeOff } from "lucide-react";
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 mb-4">
            <Bot className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">LeadFlow CRM</h1>
          <p className="text-slate-400 mt-1">AI-powered lead generation platform</p>
        </div>
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            {["Login", "Sign Up"].map((tab, i) => (
              <button key={tab} onClick={() => { setIsLogin(i === 0); setError(""); }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${(i === 0) === isLogin ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                {tab}
              </button>
            ))}
          </div>
          {error && <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
          <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-4">
            {!isLogin && (
              <>
                <div className="space-y-1"><Label>Your Name</Label><Input placeholder="Jane Smith" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="space-y-1"><Label>Organization Name</Label><Input placeholder="Acme Agency" value={form.orgName} onChange={(e) => setForm({ ...form, orgName: e.target.value })} required /></div>
              </>
            )}
            <div className="space-y-1"><Label>Email</Label><Input type="email" placeholder="you@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
            <div className="space-y-1">
              <Label>Password</Label>
              <div className="relative">
                <Input type={showPw ? "text" : "password"} placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required className="pr-10" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}</Button>
          </form>
          {isLogin && (
            <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-700">
              <strong>Demo accounts:</strong><br />
              admin@growthagency.com / password123<br />
              admin@realestatepro.com / password123
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
