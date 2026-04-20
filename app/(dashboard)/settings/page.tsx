"use client";
// app/(dashboard)/settings/page.tsx
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Building2, Zap, MessageCircle, Mail, Shield, Check, Plus, Trash2, ToggleLeft, ToggleRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { Workflow } from "@/types";

const WA_PROVIDER_INFO = {
  mock: { label: "Mock (Dev/Testing)", desc: "Logs to console. No setup required.", color: "text-slate-400" },
  twilio: { label: "Twilio WhatsApp", desc: "Production-ready. Requires Twilio account.", color: "text-blue-400" },
  meta: { label: "Meta Cloud API", desc: "Official Meta WhatsApp Business API.", color: "text-green-400" },
  baileys: { label: "Baileys (Self-hosted)", desc: "Unofficial. Requires QR scan session.", color: "text-amber-400" },
};

function WorkflowCard({ workflow, onToggle }: { workflow: Workflow; onToggle: (id: string, active: boolean) => void }) {
  const actions = workflow.actions as any[];
  return (
    <div className="flex items-start gap-4 p-4 rounded-xl border border-white/[0.07] bg-white/[0.02] hover:border-indigo-500/20 hover:bg-white/[0.04] transition-all duration-200">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-semibold text-white">{workflow.name}</p>
          <Badge variant={workflow.isActive ? "default" : "outline"} className={workflow.isActive ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/20 text-xs" : "text-xs"}>
            {workflow.isActive ? "Active" : "Paused"}
          </Badge>
        </div>
        {workflow.description && (
          <p className="text-sm text-slate-500 mb-2">{workflow.description}</p>
        )}
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="px-2 py-0.5 bg-white/[0.04] border border-white/[0.06] rounded-full">Trigger: {workflow.trigger}</span>
          <span>{actions.length} actions</span>
        </div>
      </div>
      <button
        onClick={() => onToggle(workflow.id, !workflow.isActive)}
        className="flex-shrink-0 mt-0.5 transition-transform hover:scale-110"
        title={workflow.isActive ? "Pause workflow" : "Activate workflow"}
      >
        {workflow.isActive ? (
          <ToggleRight className="w-8 h-8 text-emerald-400" />
        ) : (
          <ToggleLeft className="w-8 h-8 text-slate-600" />
        )}
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loadingWorkflows, setLoadingWorkflows] = useState(true);
  const [testWaPhone, setTestWaPhone] = useState("");
  const [testWaMsg, setTestWaMsg] = useState("Hello from LeadFlow! This is a test message.");
  const [testingWa, setTestingWa] = useState(false);
  const [waProviderInfo, setWaProviderInfo] = useState<any>(null);

  useEffect(() => {
    // Fetch workflows
    fetch("/api/workflows")
      .then((r) => r.json())
      .then((d) => { if (d.success) setWorkflows(d.data); })
      .catch(console.error)
      .finally(() => setLoadingWorkflows(false));

    // Fetch active WA provider info
    fetch("/api/whatsapp-test")
      .then((r) => r.json())
      .then((d) => { if (d.success) setWaProviderInfo(d.data); })
      .catch(console.error);
  }, []);

  const toggleWorkflow = async (id: string, isActive: boolean) => {
    try {
      const res = await fetch("/api/workflows", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setWorkflows((prev) =>
          prev.map((w) => (w.id === id ? { ...w, isActive } : w))
        );
        toast({ title: `Workflow ${isActive ? "activated" : "paused"}` });
      }
    } catch {
      toast({ title: "Failed to update workflow", variant: "destructive" });
    }
  };

  const testWhatsApp = async () => {
    if (!testWaPhone) return toast({ title: "Phone number required", variant: "destructive" });
    setTestingWa(true);
    try {
      const res = await fetch("/api/whatsapp-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testWaPhone, body: testWaMsg }),
      });
      const data = await res.json();
      if (data.success) {
        toast({
          title: "WhatsApp test sent",
          description: `Provider: ${data.data.provider} | ID: ${data.data.externalId}`,
        });
      } else {
        toast({ title: "Test failed", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Test failed", variant: "destructive" });
    } finally {
      setTestingWa(false);
    }
  };

  const activeProvider = waProviderInfo?.activeProvider || "mock";
  const providerInfo = WA_PROVIDER_INFO[activeProvider as keyof typeof WA_PROVIDER_INFO];

  return (
    <div className="p-8 space-y-8 max-w-4xl">
      <div className="animate-slide-up">
        <h1 className="text-2xl font-display font-bold text-white">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your organization, workflows, and integrations</p>
      </div>

      {/* Org Profile */}
      <section id="profile" className="space-y-4 animate-slide-up delay-1">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/20">
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <h2 className="text-lg font-display font-semibold text-white">Organization Profile</h2>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-slate-400 text-sm">Organization Name</Label>
                <Input defaultValue="Your Organization" readOnly className="bg-white/[0.02] text-slate-400" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-400 text-sm">Your Name</Label>
                <Input defaultValue={session?.user?.name || ""} readOnly className="bg-white/[0.02] text-slate-400" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-400 text-sm">Email</Label>
                <Input defaultValue={session?.user?.email || ""} readOnly className="bg-white/[0.02] text-slate-400" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-400 text-sm">Role</Label>
                <Input defaultValue={(session?.user as any)?.role || "member"} readOnly className="bg-white/[0.02] capitalize text-slate-400" />
              </div>
            </div>
            <p className="text-xs text-slate-600">
              Contact support to update your organization name or email.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Workflows */}
      <section id="workflows" className="space-y-4 animate-slide-up delay-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-500/20">
              <Zap className="w-4 h-4 text-amber-400" />
            </div>
            <h2 className="text-lg font-display font-semibold text-white">Automation Workflows</h2>
          </div>
          <Badge className="bg-blue-500/15 text-blue-300 border-blue-500/20">
            {workflows.filter((w) => w.isActive).length} active
          </Badge>
        </div>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>
              Workflows automatically qualify, score, and follow up with leads using AI.
              Toggle to pause/activate. All rules evaluate both score AND category together.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadingWorkflows ? (
              <div className="py-6 text-center text-slate-600 text-sm">Loading workflows...</div>
            ) : workflows.length === 0 ? (
              <div className="py-6 text-center text-slate-600 text-sm">
                No workflows yet. Create one via the API.
              </div>
            ) : (
              workflows.map((wf) => (
                <WorkflowCard key={wf.id} workflow={wf} onToggle={toggleWorkflow} />
              ))
            )}

            {/* Scoring legend */}
            <div className="mt-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Default Scoring Rules</p>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-red-400 font-bold">🔥 Hot</span>
                  <span className="text-slate-500">Score ≥ 70 → Immediate priority follow-up + status: contacted</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 font-bold">☀️ Warm</span>
                  <span className="text-slate-500">Score 40–69 → Nurture email after 5 minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-blue-400 font-bold">❄️ Cold</span>
                  <span className="text-slate-500">Score &lt; 40 → Re-engagement email after 24 hours</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* WhatsApp Integration */}
      <section id="whatsapp" className="space-y-4 animate-slide-up delay-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-green-500/15 border border-green-500/20">
            <MessageCircle className="w-4 h-4 text-green-400" />
          </div>
          <h2 className="text-lg font-display font-semibold text-white">WhatsApp Integration</h2>
        </div>
        <Card>
          <CardHeader>
            <CardDescription>
              Configure your WhatsApp provider. Switch providers by changing{" "}
              <code className="bg-white/[0.06] px-1.5 py-0.5 rounded text-xs text-indigo-300">WHATSAPP_PROVIDER</code>{" "}
              in your environment — zero code changes required.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Active provider indicator */}
            <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/20">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <p className="text-sm font-semibold text-emerald-300">
                  Active Provider: <span className="capitalize">{activeProvider}</span>
                </p>
                {providerInfo && (
                  <p className="text-xs text-emerald-400/70">{providerInfo.desc}</p>
                )}
              </div>
            </div>

            {/* Provider grid */}
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(WA_PROVIDER_INFO).map(([key, info]) => (
                <div
                  key={key}
                  className={`p-3.5 rounded-xl border-2 text-sm transition-all duration-200 ${
                    key === activeProvider
                      ? "border-emerald-500/30 bg-emerald-500/[0.06]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.12]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    {key === activeProvider && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    <p className={`font-semibold ${info.color}`}>{info.label}</p>
                  </div>
                  <p className="text-xs text-slate-500">{info.desc}</p>
                  <code className="text-[10px] text-slate-600 mt-1.5 block">WHATSAPP_PROVIDER={key}</code>
                </div>
              ))}
            </div>

            {/* Test sender */}
            <div className="space-y-3 pt-3 border-t border-white/[0.06]">
              <p className="text-sm font-semibold text-slate-300">Test WhatsApp Message</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-slate-400 text-sm">To Phone Number</Label>
                  <Input
                    placeholder="+1 415 555 0123"
                    value={testWaPhone}
                    onChange={(e) => setTestWaPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-400 text-sm">Message</Label>
                  <Input
                    value={testWaMsg}
                    onChange={(e) => setTestWaMsg(e.target.value)}
                  />
                </div>
              </div>
              <Button onClick={testWhatsApp} disabled={testingWa} variant="outline">
                <MessageCircle className="w-4 h-4 mr-2" />
                {testingWa ? "Sending..." : `Send Test via ${activeProvider}`}
              </Button>
              {activeProvider === "mock" && (
                <p className="text-xs text-slate-600">
                  Mock mode: message will be logged to server console — no actual WhatsApp delivery.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Tenant Isolation Audit */}
      <section className="space-y-4 animate-slide-up delay-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/20">
            <Shield className="w-4 h-4 text-purple-400" />
          </div>
          <h2 className="text-lg font-display font-semibold text-white">Security & Tenant Isolation</h2>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {[
                { label: "org_id enforced on all DB queries", status: true },
                { label: "JWT session provides orgId (never from request body)", status: true },
                { label: "Lead ownership verified before update/delete", status: true },
                { label: "AI qualification checks org ownership before processing", status: true },
                { label: "Workflow engine validates orgId before execution", status: true },
                { label: "Dashboard stats scoped to authenticated org only", status: true },
                { label: "Message logs scoped per org", status: true },
              ].map(({ label, status }) => (
                <div key={label} className="flex items-center gap-2.5 text-sm">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${status ? "bg-emerald-500/15 border border-emerald-500/20" : "bg-red-500/15 border border-red-500/20"}`}>
                    <Check className={`w-3 h-3 ${status ? "text-emerald-400" : "text-red-400"}`} />
                  </div>
                  <span className="text-slate-400">{label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
