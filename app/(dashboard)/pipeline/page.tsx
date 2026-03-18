"use client";
// app/(dashboard)/pipeline/page.tsx
import { useEffect, useState, useRef } from "react";
import { Flame, Thermometer, Snowflake, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import type { Lead, LeadStatus } from "@/types";

const COLUMNS: { status: LeadStatus; label: string; color: string; bg: string }[] = [
  { status: "new", label: "New", color: "text-indigo-700", bg: "bg-indigo-50 border-indigo-200" },
  { status: "contacted", label: "Contacted", color: "text-blue-700", bg: "bg-blue-50 border-blue-200" },
  { status: "qualified", label: "Qualified", color: "text-amber-700", bg: "bg-amber-50 border-amber-200" },
  { status: "converted", label: "Converted", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
];

const CATEGORY_ICON: Record<string, JSX.Element> = {
  Hot: <Flame className="w-3 h-3 text-red-500" />,
  Warm: <Thermometer className="w-3 h-3 text-amber-500" />,
  Cold: <Snowflake className="w-3 h-3 text-blue-500" />,
};

function LeadCard({ lead, onDragStart }: { lead: Lead; onDragStart: (e: React.DragEvent, lead: Lead) => void }) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, lead)}
      className="bg-white rounded-lg border border-slate-200 p-3 shadow-sm hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-slate-900 text-sm leading-tight">{lead.name}</p>
        <div className="flex items-center gap-1 flex-shrink-0">
          {CATEGORY_ICON[lead.category]}
          <span className="text-xs font-bold text-slate-600 flex items-center gap-0.5">
            <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
            {lead.score}
          </span>
        </div>
      </div>

      <div className="space-y-1">
        {lead.email && (
          <p className="text-xs text-slate-400 truncate">{lead.email}</p>
        )}
        {lead.phone && (
          <p className="text-xs text-slate-400">{lead.phone}</p>
        )}
          <Badge variant="outline" className="text-xs py-0 capitalize">
            {lead.source}
          </Badge>
      </div>

      {lead.notes && (
        <p className="text-xs text-slate-400 mt-2 line-clamp-2 italic">
          "{lead.notes}"
        </p>
      )}

      <p className="text-xs text-slate-300 mt-2">
        {new Date(lead.createdAt).toLocaleDateString()}
      </p>
    </div>
  );
}

function KanbanColumn({
  status,
  label,
  color,
  bg,
  leads,
  onDrop,
  onDragStart,
}: {
  status: LeadStatus;
  label: string;
  color: string;
  bg: string;
  leads: Lead[];
  onDrop: (status: LeadStatus) => void;
  onDragStart: (e: React.DragEvent, lead: Lead) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      className={`flex flex-col rounded-xl border-2 ${bg} min-h-[500px] w-72 flex-shrink-0 transition-all ${
        isDragOver ? "scale-[1.02] shadow-lg ring-2 ring-blue-400" : ""
      }`}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setIsDragOver(false); onDrop(status); }}
    >
      {/* Column header */}
      <div className="px-4 py-3 border-b border-current/10">
        <div className="flex items-center justify-between">
          <h3 className={`font-semibold text-sm ${color}`}>{label}</h3>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full bg-white/60 ${color}`}>
            {leads.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 p-3 space-y-2 overflow-y-auto">
        {leads.map((lead) => (
          <LeadCard key={lead.id} lead={lead} onDragStart={onDragStart} />
        ))}
        {leads.length === 0 && (
          <div className="flex items-center justify-center h-24 rounded-lg border-2 border-dashed border-current/20">
            <p className={`text-xs ${color} opacity-50`}>Drop leads here</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PipelinePage() {
  const { toast } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const draggedLead = useRef<Lead | null>(null);

  useEffect(() => {
    fetch("/api/leads?pageSize=100")
      .then((r) => r.json())
      .then((d) => { if (d.success) setLeads(d.data.items); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDragStart = (e: React.DragEvent, lead: Lead) => {
    draggedLead.current = lead;
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (targetStatus: LeadStatus) => {
    const lead = draggedLead.current;
    if (!lead || lead.status === targetStatus) return;

    // Optimistic update
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, status: targetStatus } : l))
    );

    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus }),
      });
      const data = await res.json();
      if (!data.success) {
        // Rollback
        setLeads((prev) =>
          prev.map((l) => (l.id === lead.id ? { ...l, status: lead.status } : l))
        );
        toast({ title: "Update failed", variant: "destructive" });
      } else {
        toast({
          title: "Status updated",
          description: `${lead.name} → ${targetStatus}`,
        });
      }
    } catch {
      setLeads((prev) =>
        prev.map((l) => (l.id === lead.id ? { ...l, status: lead.status } : l))
      );
      toast({ title: "Network error", variant: "destructive" });
    }

    draggedLead.current = null;
  };

  const getColumnLeads = (status: LeadStatus) =>
    leads
      .filter((l) => l.status === status)
      .sort((a, b) => b.score - a.score);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading pipeline...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pipeline</h1>
        <p className="text-slate-500 mt-1">
          Drag and drop leads between stages — changes sync instantly
        </p>
      </div>

      {/* Summary row */}
      <div className="flex gap-4">
        {COLUMNS.map(({ status, label, color }) => (
          <div key={status} className="text-center">
            <p className={`text-2xl font-bold ${color}`}>
              {leads.filter((l) => l.status === status).length}
            </p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
        <div className="text-center ml-auto">
          <p className="text-2xl font-bold text-emerald-600">
            {leads.filter((l) => l.status === "converted").length > 0
              ? Math.round(
                  (leads.filter((l) => l.status === "converted").length /
                    leads.length) *
                    100
                )
              : 0}%
          </p>
          <p className="text-xs text-slate-500">Conversion</p>
        </div>
      </div>

      {/* Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {COLUMNS.map(({ status, label, color, bg }) => (
          <KanbanColumn
            key={status}
            status={status}
            label={label}
            color={color}
            bg={bg}
            leads={getColumnLeads(status)}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
          />
        ))}
      </div>
    </div>
  );
}
