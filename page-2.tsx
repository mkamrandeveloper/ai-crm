"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// ── Types ─────────────────────────────────────
interface Lead {
  id: string;
  name: string;
  email: string;
  company?: string;
  score?: number;
  category?: "Hot" | "Warm" | "Cold";
  status?: string;
  aiSummary?: string;
  activities?: number;
  relationship?: { current: number; change: number };
  createdAt?: string;
}

type FilterType = "all" | "highscore" | "warm" | "hot" | "new";
type SortType = "score" | "name" | "date";

const DEMO_LEADS: Lead[] = [
  { id: "1", name: "Sarah Chen", email: "sarah@techinnovate.com", company: "TechInnovate", score: 92, category: "Hot", status: "Active", relationship: { current: 15, change: 2 } },
  { id: "2", name: "Marto Jim", email: "marto@techinnovate.com", company: "TechInnovate", score: 85, category: "Warm", status: "Active", relationship: { current: 23, change: 3 } },
  { id: "3", name: "Dark Jofin", email: "dark@techinnovate.com", company: "TechInnovate", score: 85, category: "Warm", status: "Active", relationship: { current: 23, change: 3 } },
  { id: "4", name: "Seny N.", email: "seny@techinno.com", company: "TechInno", score: 85, category: "Hot", status: "Active", relationship: { current: 20, change: 1 } },
  { id: "5", name: "Sarah Chen", email: "sarah2@techinnovate.com", company: "TechInnovate", score: 85, category: "Warm", status: "Active", relationship: { current: 32, change: 7 } },
  { id: "6", name: "Meeting (KM)", email: "meeting@techinnovate.com", company: "TechInnovate", score: 85, category: "Warm", status: "Active", relationship: { current: 32, change: 4 } },
  { id: "7", name: "Jung Will", email: "jung@techinnovate.com", company: "TechInnovate", score: 85, category: "Hot", status: "Active", relationship: { current: 32, change: 7 } },
];

// ── Helpers ───────────────────────────────────
const catStyles = (cat?: Lead["category"]) => {
  switch (cat) {
    case "Hot": return { dot: "#ef4444", glow: "rgba(239,68,68,0.5)" };
    case "Warm": return { dot: "#f59e0b", glow: "rgba(245,158,11,0.5)" };
    default: return { dot: "#38bdf8", glow: "rgba(56,189,248,0.5)" };
  }
};

const getInitials = (name: string) =>
  name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

// ── Lead Card ─────────────────────────────────
function LeadCard({ lead, onDelete, onContact, onNote, index }: {
  lead: Lead;
  onDelete: (id: string) => void;
  onContact: (lead: Lead) => void;
  onNote: (lead: Lead) => void;
  index: number;
}) {
  const cs = catStyles(lead.category);
  const scorePercent = ((lead.score ?? 0) / 100) * 100;

  return (
    <div
      className="glass-card-3d p-5 animate-slide-in"
      style={{ opacity: 0, animationDelay: `${index * 60}ms` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, rgba(99,102,241,0.6), rgba(139,92,246,0.4))",
              border: "2px solid rgba(99,102,241,0.35)",
            }}
          >
            {getInitials(lead.name)}
          </div>
          <div>
            <div className="font-semibold text-sm leading-tight" style={{ color: "var(--text-primary)" }}>
              {lead.name}
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
              {lead.company ?? lead.email}
            </div>
          </div>
        </div>
        {/* Active badge */}
        <div className="flex items-center gap-1.5 text-xs" style={{ color: "#34d399" }}>
          <div className="dot-active animate-pulse-glow" />
          Active
        </div>
      </div>

      {/* Score */}
      <div className="mb-3">
        <div className="flex items-baseline gap-1 mb-2">
          <span className="text-3xl font-bold" style={{ fontFamily: "Syne, sans-serif", color: "var(--accent-cyan)" }}>
            {lead.score ?? 85}
          </span>
          <span className="text-sm" style={{ color: "var(--text-secondary)" }}>/100</span>
          <div className="ml-auto flex gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
            <span>Email</span>
            <span>Call</span>
          </div>
        </div>

        {/* Score bar */}
        <div className="score-bar-track">
          <div
            className="score-bar-fill"
            style={{ width: `${scorePercent}%`, transition: "width 0.8s ease" }}
          >
            <div className="score-bar-thumb" />
          </div>
        </div>
      </div>

      {/* Relationship */}
      {lead.relationship && (
        <div className="text-xs mb-4" style={{ color: "var(--text-secondary)" }}>
          Relationship:{" "}
          <span style={{ color: "rgba(200,210,255,0.7)" }}>
            {lead.relationship.current} → {lead.relationship.change}
          </span>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap">
        <button className="btn-contact" onClick={() => onContact(lead)}>
          [C] Contact
        </button>
        <button className="btn-note" onClick={() => onNote(lead)}>
          [N] Note
        </button>
        <button className="btn-delete" onClick={() => onDelete(lead.id)}>
          [C] Delete
        </button>
      </div>
    </div>
  );
}

// ── Add Lead Modal ────────────────────────────
function AddLeadModal({ onClose, onAdd }: { onClose: () => void; onAdd: (lead: Partial<Lead>) => void }) {
  const [form, setForm] = useState({ name: "", email: "", company: "", phone: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name || !form.email) return;
    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const lead = await res.json();
        onAdd(lead);
        onClose();
      }
    } catch {
      onAdd({ ...form, id: Date.now().toString(), score: 0, category: "Cold", status: "Active" });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(5,7,20,0.85)", backdropFilter: "blur(8px)" }}
    >
      <div className="glass-card p-8 w-full max-w-md animate-slide-in" style={{ opacity: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold" style={{ fontFamily: "Syne, sans-serif", color: "var(--text-primary)" }}>
            Add New Lead
          </h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)", fontSize: "20px" }}>×</button>
        </div>

        <div className="space-y-4">
          {[
            { key: "name", label: "Full Name", placeholder: "Sarah Chen", type: "text" },
            { key: "email", label: "Email", placeholder: "sarah@company.com", type: "email" },
            { key: "company", label: "Company", placeholder: "TechInnovate", type: "text" },
            { key: "phone", label: "Phone", placeholder: "+1 (555) 000-0000", type: "tel" },
          ].map(({ key, label, placeholder, type }) => (
            <div key={key}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                value={(form as any)[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                className="search-bar"
                style={{ paddingLeft: "16px" }}
              />
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 btn-action py-2.5">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
            style={{
              background: "linear-gradient(135deg, #6366f1, #818cf8)",
              border: "none",
              color: "#fff",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Adding..." : "Add Lead"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Leads Page ───────────────────────────
export default function LeadsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [leads, setLeads] = useState<Lead[]>(DEMO_LEADS);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [sort, setSort] = useState<SortType>("score");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Open add modal if ?action=add
  useEffect(() => {
    if (searchParams?.get("action") === "add") setShowModal(true);
  }, [searchParams]);

  // Fetch real leads
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/leads?limit=50");
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.leads) && json.leads.length > 0) {
            setLeads(json.leads.map((l: any) => ({
              ...l,
              relationship: l.relationship ?? { current: Math.floor(Math.random() * 40 + 10), change: Math.floor(Math.random() * 8 + 1) },
            })));
          }
        }
      } catch {
        // keep demo data
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
    try {
      await fetch(`/api/leads/${id}`, { method: "DELETE" });
    } catch {}
  }, []);

  const handleAdd = useCallback((lead: Partial<Lead>) => {
    setLeads((prev) => [{ ...lead, id: lead.id ?? Date.now().toString() } as Lead, ...prev]);
  }, []);

  // Filter & sort
  const filtered = leads
    .filter((l) => {
      const q = search.toLowerCase();
      const matchSearch = !q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || (l.company ?? "").toLowerCase().includes(q);
      const matchFilter =
        filter === "all" ? true :
        filter === "highscore" ? (l.score ?? 0) >= 80 :
        filter === "warm" ? l.category === "Warm" :
        filter === "hot" ? l.category === "Hot" :
        filter === "new" ? l.status === "New" || !l.status :
        true;
      return matchSearch && matchFilter;
    })
    .sort((a, b) => {
      if (sort === "score") return (b.score ?? 0) - (a.score ?? 0);
      if (sort === "name") return a.name.localeCompare(b.name);
      return 0;
    });

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-deep)" }}>
      <div className="stars-bg" />

      <div className="relative z-10 p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">

        {/* ── Header ─────────────────────────── */}
        <div className="mb-2">
          <h1 className="text-2xl font-bold" style={{ fontFamily: "Syne, sans-serif", background: "linear-gradient(135deg, #38bdf8, #818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            3D AI Lead Management View
          </h1>
        </div>

        {/* ── Search + Add ────────────────────── */}
        <div className="flex gap-4 items-center">
          {/* Search */}
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(200,210,255,0.4)" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="search"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-bar"
            />
          </div>
          {/* Add Lead */}
          <button className="btn-add-lead" onClick={() => setShowModal(true)}>
            Add Lead
          </button>
        </div>

        {/* ── Filters + Sort ──────────────────── */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          {/* Filter chips */}
          <div className="flex gap-2 flex-wrap">
            {([
              { key: "all", label: "All" },
              { key: "highscore", label: "High Score" },
              { key: "warm", label: "Warm", cls: "warm" },
              { key: "hot", label: "Hot", cls: "hot" },
              { key: "new", label: "New", cls: "new" },
            ] as { key: FilterType; label: string; cls?: string }[]).map(({ key, label, cls }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`filter-chip ${cls ?? ""} ${filter === key ? "active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Sort + Filter dropdowns */}
          <div className="flex gap-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortType)}
              className="glass-card px-4 py-2 rounded-xl text-sm outline-none cursor-pointer"
              style={{ color: "var(--text-primary)", background: "rgba(14,18,40,0.8)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <option value="score">Sort By: AI Score</option>
              <option value="name">Sort By: Name</option>
              <option value="date">Sort By: Date</option>
            </select>
            <select
              className="glass-card px-4 py-2 rounded-xl text-sm outline-none cursor-pointer"
              style={{ color: "var(--text-primary)", background: "rgba(14,18,40,0.8)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <option>Filter: All Categories</option>
              <option>Hot</option>
              <option>Warm</option>
              <option>Cold</option>
            </select>
          </div>
        </div>

        {/* ── Lead Cards Grid ─────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="text-sm animate-pulse-glow" style={{ color: "var(--text-secondary)" }}>Loading leads...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="text-4xl">🔍</div>
            <div className="text-base" style={{ color: "var(--text-secondary)" }}>No leads match your search.</div>
            <button className="btn-action px-6 py-2" onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((lead, i) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                index={i}
                onDelete={handleDelete}
                onContact={(l) => window.open(`mailto:${l.email}`)}
                onNote={(l) => router.push(`/leads/${l.id}`)}
              />
            ))}
          </div>
        )}

        {/* Count */}
        <div className="text-xs text-center pb-4" style={{ color: "var(--text-secondary)" }}>
          Showing {filtered.length} of {leads.length} leads
        </div>
      </div>

      {/* ── Add Lead Modal ──────────────────── */}
      {showModal && (
        <AddLeadModal onClose={() => setShowModal(false)} onAdd={handleAdd} />
      )}
    </div>
  );
}
