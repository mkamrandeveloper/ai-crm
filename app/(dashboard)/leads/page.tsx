"use client";
// app/(dashboard)/leads/page.tsx
import { useEffect, useState, useCallback } from "react";
import {
  Search, Plus, Filter, ChevronDown, Bot, Mail, MessageCircle, X, Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import type { Lead, LeadStatus, LeadCategory } from "@/types";

const STATUS_COLORS: Record<string, string> = {
  new: "bg-indigo-100 text-indigo-700",
  contacted: "bg-blue-100 text-blue-700",
  qualified: "bg-amber-100 text-amber-700",
  converted: "bg-emerald-100 text-emerald-700",
  lost: "bg-slate-100 text-slate-600",
};

const CATEGORY_COLORS: Record<string, string> = {
  Hot: "bg-red-100 text-red-700",
  Warm: "bg-orange-100 text-orange-700",
  Cold: "bg-blue-100 text-blue-700",
};

const CATEGORY_ICONS: Record<string, string> = { Hot: "🔥", Warm: "☀️", Cold: "❄️" };

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 70 ? "text-red-600 bg-red-50" :
    score >= 40 ? "text-amber-600 bg-amber-50" :
    "text-blue-600 bg-blue-50";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${color}`}>
      <Star className="w-2.5 h-2.5" />
      {score}
    </span>
  );
}

function LeadDrawer({
  lead,
  onClose,
  onUpdate,
}: {
  lead: Lead | null;
  onClose: () => void;
  onUpdate: (updated: Lead) => void;
}) {
  const { toast } = useToast();
  const [qualifying, setQualifying] = useState(false);
  const [notes, setNotes] = useState(lead?.notes || "");
  const [status, setStatus] = useState<LeadStatus>(lead?.status as LeadStatus || "new");
  const [saving, setSaving] = useState(false);
  const [qualification, setQualification] = useState<any>(null);

  useEffect(() => {
    if (lead) {
      setNotes(lead.notes || "");
      setStatus(lead.status as LeadStatus);
      setQualification(null);
    }
  }, [lead]);

  if (!lead) return null;

  const runQualify = async () => {
    setQualifying(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}/qualify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const data = await res.json();
      if (data.success) {
        setQualification(data.data.qualification);
        onUpdate({ ...lead, score: data.data.lead.score, category: data.data.lead.category });
        toast({ title: "Lead qualified", description: `Score: ${data.data.qualification.score}/100 — ${data.data.qualification.category}` });
      }
    } catch {
      toast({ title: "Qualification failed", variant: "destructive" });
    } finally {
      setQualifying(false);
    }
  };

  const saveChanges = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, status }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdate({ ...lead, notes, status });
        toast({ title: "Saved", description: "Lead updated successfully" });
      }
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={!!lead} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {lead.name}
            <Badge className={CATEGORY_COLORS[lead.category]}>
              {CATEGORY_ICONS[lead.category]} {lead.category}
            </Badge>
          </SheetTitle>
          <SheetDescription>{lead.email || lead.phone || "No contact info"}</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Quick info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Source", lead.source],
              ["Score", `${lead.score}/100`],
              ["Created", new Date(lead.createdAt).toLocaleDateString()],
              ["Status", lead.status.charAt(0).toUpperCase() + lead.status.slice(1)],
            ].map(([k, v]) => (
              <div key={k} className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-500">{k}</p>
                <p className="font-medium text-slate-900 truncate">{v}</p>
              </div>
            ))}
          </div>

          {/* AI Qualify button */}
          <div className="space-y-3">
            <Button
              className="w-full bg-purple-600 hover:bg-purple-700"
              onClick={runQualify}
              disabled={qualifying}
            >
              <Bot className="w-4 h-4 mr-2" />
              {qualifying ? "Qualifying with AI..." : "Run AI Qualification"}
            </Button>

            {qualification && (
              <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-purple-700">{qualification.score}</span>
                  <span className="text-sm text-purple-600">/ 100</span>
                  <Badge className={`ml-auto ${CATEGORY_COLORS[qualification.category]}`}>
                    {qualification.category}
                  </Badge>
                </div>
                <p className="text-sm text-purple-800">{qualification.summary}</p>
                <div className="border-t border-purple-200 pt-2">
                  <p className="text-xs font-semibold text-purple-700 mb-1">Suggested Reply</p>
                  <p className="text-xs text-purple-600 italic">"{qualification.suggestedReply}"</p>
                </div>
              </div>
            )}
          </div>

          {/* Status update */}
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as LeadStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["new", "contacted", "qualified", "converted", "lost"].map((s) => (
                  <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about this lead..."
              rows={5}
              className="resize-none"
            />
          </div>

          <Button onClick={saveChanges} disabled={saving} className="w-full">
            {saving ? "Saving..." : "Save Changes"}
          </Button>

          {/* Contact actions */}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="w-full" disabled={!lead.email}>
              <Mail className="w-3.5 h-3.5 mr-1.5" />
              Email
            </Button>
            <Button variant="outline" size="sm" className="w-full" disabled={!lead.phone}>
              <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
              WhatsApp
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function AddLeadModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (lead: Lead) => void;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", source: "manual", notes: "" });

  const submit = async () => {
    if (!form.name.trim()) return toast({ title: "Name is required", variant: "destructive" });
    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        onCreated(data.data);
        onClose();
        setForm({ name: "", email: "", phone: "", source: "manual", notes: "" });
        toast({ title: "Lead created", description: `${form.name} added to your pipeline` });
      } else {
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Failed to create lead", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add New Lead</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-slate-400" /></button>
        </div>
        <div className="space-y-3">
          {[
            { label: "Name *", key: "name", placeholder: "John Smith", type: "text" },
            { label: "Email", key: "email", placeholder: "john@example.com", type: "email" },
            { label: "Phone", key: "phone", placeholder: "+1 415 555 0123", type: "tel" },
          ].map(({ label, key, placeholder, type }) => (
            <div key={key} className="space-y-1">
              <Label>{label}</Label>
              <Input
                type={type}
                placeholder={placeholder}
                value={(form as any)[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="space-y-1">
            <Label>Source</Label>
            <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["manual", "web_form", "webhook", "whatsapp", "referral"].map((s) => (
                  <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Notes</Label>
            <Textarea placeholder="Initial notes..." rows={3} className="resize-none" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={submit} disabled={loading} className="flex-1">
            {loading ? "Creating..." : "Create Lead"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (categoryFilter !== "all") params.set("category", categoryFilter);

    try {
      const res = await fetch(`/api/leads?${params}`);
      const data = await res.json();
      if (data.success) {
        setLeads(data.data.items);
        setTotal(data.data.total);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search, statusFilter, categoryFilter, page]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const updateLead = (updated: Lead) => {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? { ...l, ...updated } : l)));
    if (selectedLead?.id === updated.id) setSelectedLead({ ...selectedLead, ...updated });
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
          <p className="text-slate-500 mt-1">{total} total leads in your pipeline</p>
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Lead
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {["new", "contacted", "qualified", "converted", "lost"].map((s) => (
              <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {["Hot", "Warm", "Cold"].map((c) => (
              <SelectItem key={c} value={c}>{CATEGORY_ICONS[c]} {c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                {["Name", "Contact", "Source", "Status", "Score", "Category", "Added"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-slate-100 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    No leads found. Create your first lead!
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                    onClick={() => setSelectedLead(lead)}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{lead.name}</td>
                    <td className="px-4 py-3 text-slate-500">
                      <div>{lead.email || "—"}</div>
                      <div className="text-xs">{lead.phone || ""}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 capitalize">{lead.source}</td>
                    <td className="px-4 py-3">
                      <Badge className={STATUS_COLORS[lead.status]}>
                        {lead.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <ScoreBadge score={lead.score} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={CATEGORY_COLORS[lead.category]}>
                        {CATEGORY_ICONS[lead.category]} {lead.category}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 20 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-sm text-slate-500">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <LeadDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} onUpdate={updateLead} />
      <AddLeadModal open={showAddModal} onClose={() => setShowAddModal(false)} onCreated={(lead) => { setLeads((prev) => [lead, ...prev]); setTotal((t) => t + 1); }} />
    </div>
  );
}
