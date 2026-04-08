"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// ── Types ─────────────────────────────────────
interface DashboardData {
  totalLeads: number;
  newLeads: number;
  avgScore: number;
  conversionRate: number;
  pipeline: { new: number; engaged: number; qualified: number; converted: number };
  recentLeads: Lead[];
  aiInsights: string[];
}

interface Lead {
  id: string;
  name: string;
  score: number;
  category: "Hot" | "Warm" | "Cold";
  email: string;
  company?: string;
}

const DEMO_DATA: DashboardData = {
  totalLeads: 595,
  newLeads: 45,
  avgScore: 85,
  conversionRate: 12,
  pipeline: { new: 250, engaged: 180, qualified: 120, converted: 45 },
  recentLeads: [
    { id: "1", name: "Sarah Chen", score: 92, category: "Hot", email: "sarah@techinnovate.com", company: "TechInnovate" },
    { id: "2", name: "David Kim", score: 88, category: "Warm", email: "david@nexus.io", company: "Nexus Corp" },
    { id: "3", name: "Jun Rimmeth", score: 78, category: "Warm", email: "jun@startups.co", company: "Startups Co" },
    { id: "4", name: "Maria Voss", score: 69, category: "Cold", email: "maria@alpha.io", company: "Alpha Labs" },
  ],
  aiInsights: [
    "Convert the new trigger lead transitions/conversions",
    "Focus on implementations visiting accelerate data scores",
    "Concentrated the conversion rate & improvements AI Insights",
  ],
};

// ── Funnel SVG ────────────────────────────────
function LeadFunnel({ data }: { data: DashboardData["pipeline"] }) {
  const stages = [
    { label: "New", count: data.new, color: "#6366f1", y: 0, width: 280, height: 60 },
    { label: "Engaged", count: data.engaged, color: "#7c3aed", y: 60, width: 220, height: 60 },
    { label: "Qualified", count: data.qualified, color: "#9333ea", y: 120, width: 150, height: 60 },
    { label: "Converted", count: data.converted, color: "#a855f7", y: 180, width: 90, height: 60 },
  ];

  return (
    <div className="relative flex flex-col items-center justify-center h-full py-4">
      {/* SVG Funnel */}
      <svg
        viewBox="0 0 320 280"
        className="w-full max-w-xs funnel-glow animate-float"
        style={{ filter: "drop-shadow(0 0 30px rgba(129,140,248,0.6))" }}
      >
        <defs>
          <linearGradient id="funnelGrad0" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="funnelGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="funnelGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9333ea" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#9333ea" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="funnelGrad3" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.5" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* Funnel segments as trapezoids */}
        {/* New - widest */}
        <path d="M20,10 L300,10 L260,68 L60,68 Z" fill="url(#funnelGrad0)" stroke="rgba(99,102,241,0.8)" strokeWidth="1" filter="url(#glow)" />
        {/* Engaged */}
        <path d="M60,72 L260,72 L230,130 L90,130 Z" fill="url(#funnelGrad1)" stroke="rgba(124,58,237,0.8)" strokeWidth="1" filter="url(#glow)" />
        {/* Qualified */}
        <path d="M90,134 L230,134 L205,192 L115,192 Z" fill="url(#funnelGrad2)" stroke="rgba(147,51,234,0.8)" strokeWidth="1" filter="url(#glow)" />
        {/* Converted - cylinder bottom */}
        <rect x="115" y="196" width="90" height="48" rx="8" fill="url(#funnelGrad3)" stroke="rgba(168,85,247,0.8)" strokeWidth="1" filter="url(#glow)" />
        <ellipse cx="160" cy="196" rx="45" ry="8" fill="rgba(168,85,247,0.5)" />
        <ellipse cx="160" cy="244" rx="45" ry="8" fill="rgba(168,85,247,0.3)" />

        {/* Glowing dots inside funnel */}
        <circle cx="160" cy="39" r="5" fill="#a5b4fc" opacity="0.9" filter="url(#glow)">
          <animate attributeName="opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle cx="160" cy="101" r="5" fill="#c4b5fd" opacity="0.9" filter="url(#glow)">
          <animate attributeName="opacity" values="0.6;1;0.6" dur="2.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="160" cy="163" r="5" fill="#d8b4fe" opacity="0.9" filter="url(#glow)">
          <animate attributeName="opacity" values="0.6;1;0.6" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx="160" cy="220" r="5" fill="#e9d5ff" opacity="0.9" filter="url(#glow)">
          <animate attributeName="opacity" values="0.6;1;0.6" dur="1.8s" repeatCount="indefinite" />
        </circle>
      </svg>

      {/* Stage labels on the right */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col gap-6 pr-2">
        {[
          { label: "New", count: data.new, color: "#a5b4fc" },
          { label: "Engaged", count: data.engaged, color: "#c4b5fd" },
          { label: "Qualified", count: data.qualified, color: "#d8b4fe" },
          { label: "Converted", count: data.converted, color: "#e9d5ff" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color, boxShadow: `0 0 6px ${s.color}` }} />
            <div className="text-right">
              <div className="text-xs font-medium" style={{ color: s.color }}>{s.label}</div>
              <div className="text-xs font-bold" style={{ color: "rgba(200,210,255,0.8)" }}>({s.count})</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Category color helpers ────────────────────
const catColor = (cat: Lead["category"]) => ({
  Hot: { dot: "#ef4444", text: "#f87171", bar: "#ef4444" },
  Warm: { dot: "#f59e0b", text: "#fbbf24", bar: "#f59e0b" },
  Cold: { dot: "#38bdf8", text: "#38bdf8", bar: "#38bdf8" },
}[cat]);

// ── Priority priority row ─────────────────────
function LeadRow({ lead, delay }: { lead: Lead; delay: number }) {
  const c = catColor(lead.category);
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl animate-slide-in"
      style={{
        background: "rgba(14,18,45,0.7)",
        border: "1px solid rgba(255,255,255,0.06)",
        animationDelay: `${delay}ms`,
        opacity: 0,
      }}
    >
      {/* Priority indicator bar */}
      <div className="priority-bar w-1" style={{ background: c.bar, minHeight: "36px", boxShadow: `0 0 6px ${c.bar}` }} />
      {/* Avatar */}
      <div className="avatar" style={{ background: `linear-gradient(135deg, ${c.bar}33, ${c.bar}22)`, borderColor: `${c.bar}44` }}>
        {lead.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
      </div>
      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{lead.name}</span>
          <span className="text-xs font-medium px-1.5 py-0.5 rounded-md" style={{ background: `${c.bar}22`, color: c.text, border: `1px solid ${c.bar}44` }}>
            {lead.score}, {lead.category}
          </span>
        </div>
        <div className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>{lead.email}</div>
      </div>
      {/* Priority badge */}
      <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
        <div className="w-2 h-2 rounded-full animate-pulse-glow" style={{ background: c.dot, boxShadow: `0 0 6px ${c.dot}` }} />
        Priority
      </div>
      {/* Action btn */}
      <button className="btn-action text-xs">Action</button>
      <button className="text-lg" style={{ color: "rgba(200,210,255,0.3)", background: "none", border: "none", cursor: "pointer" }}>···</button>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────
export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>(DEMO_DATA);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/dashboard");
        if (res.ok) {
          const json = await res.json();
          setData((prev) => ({
            ...prev,
            newLeads: json.stats?.newLeads ?? prev.newLeads,
            avgScore: json.stats?.avgScore ?? prev.avgScore,
            conversionRate: json.stats?.conversionRate ?? prev.conversionRate,
            pipeline: json.pipeline ?? prev.pipeline,
            recentLeads: json.recentLeads ?? prev.recentLeads,
          }));
        }
      } catch {
        // use demo data
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-deep)" }}>
      {/* Stars BG */}
      <div className="stars-bg" />

      <div className="relative z-10 p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">

        {/* ── Header ─────────────────────────── */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            {/* LeadFlow AI logo */}
            <div className="flex items-center gap-2">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <path d="M14 2C14 2 7 6 4 12C2 16 3 21 7 24C10 26 14 27 14 27C14 27 18 26 21 24C25 21 26 16 24 12C21 6 14 2 14 2Z" fill="url(#logoGrad)" opacity="0.9"/>
                <path d="M14 6L9 11L12 14L9 17L14 22L19 17L16 14L19 11L14 6Z" fill="white" opacity="0.9"/>
                <defs>
                  <linearGradient id="logoGrad" x1="4" y1="2" x2="24" y2="27">
                    <stop stopColor="#38bdf8"/>
                    <stop offset="1" stopColor="#818cf8"/>
                  </linearGradient>
                </defs>
              </svg>
              <span className="text-2xl font-bold" style={{ fontFamily: "Syne, sans-serif", background: "linear-gradient(135deg, #38bdf8, #818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                LeadFlow AI
              </span>
            </div>
          </div>
          {/* Nav controls */}
          <div className="flex items-center gap-3">
            <button className="glass-card p-2.5 rounded-xl" title="Undo" style={{ cursor: "pointer" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(200,210,255,0.7)" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <button className="glass-card p-2.5 rounded-xl" title="Refresh" style={{ cursor: "pointer" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(200,210,255,0.7)" strokeWidth="2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M21 21v-5h-5"/></svg>
            </button>
            <Link href="/leads" className="glass-card px-4 py-2 rounded-xl text-sm font-medium" style={{ color: "var(--text-secondary)", textDecoration: "none" }}>
              Manage Leads →
            </Link>
          </div>
        </div>

        {/* ── Main Grid ──────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

          {/* Left column: stat cards */}
          <div className="lg:col-span-3 flex flex-col gap-5">
            {/* Lead Score */}
            <div className="glass-card p-5 animate-slide-in delay-1" style={{ opacity: 0 }}>
              <div className="text-sm font-medium mb-3" style={{ color: "var(--text-secondary)" }}>Lead Score</div>
              <div className="text-4xl font-bold mb-3" style={{ fontFamily: "Syne, sans-serif", color: "var(--text-primary)" }}>
                Avg {data.avgScore}
              </div>
              <div className="stat-bar w-3/4" />
            </div>

            {/* New Leads */}
            <div className="glass-card p-5 animate-slide-in delay-2" style={{ opacity: 0 }}>
              <div className="text-sm font-medium mb-3" style={{ color: "var(--text-secondary)" }}>New Leads</div>
              <div className="text-4xl font-bold mb-3" style={{ fontFamily: "Syne, sans-serif", color: "var(--text-primary)" }}>
                {data.newLeads}
              </div>
              <div className="stat-bar w-1/2" style={{ background: "linear-gradient(90deg, #38bdf8, #22d3ee)" }} />
            </div>

            {/* Quick actions */}
            <div className="glass-card p-5 animate-slide-in delay-3" style={{ opacity: 0 }}>
              <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "var(--text-secondary)" }}>Quick Actions</div>
              <div className="flex flex-col gap-2">
                <Link href="/leads?action=add" className="btn-action text-center text-sm block" style={{ textDecoration: "none" }}>+ Add Lead</Link>
                <Link href="/pipeline" className="btn-action text-center text-sm block" style={{ textDecoration: "none" }}>Pipeline View</Link>
              </div>
            </div>
          </div>

          {/* Center: Lead Pipeline Funnel */}
          <div className="lg:col-span-6">
            <div className="glass-card p-6 h-full min-h-[360px] animate-slide-in delay-1" style={{ opacity: 0 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>Lead Pipeline</h2>
                <div className="text-xs px-2 py-1 rounded-lg" style={{ background: "rgba(99,102,241,0.15)", color: "var(--accent-purple)", border: "1px solid rgba(99,102,241,0.25)" }}>
                  Live
                </div>
              </div>
              <div className="relative" style={{ height: "280px" }}>
                <LeadFunnel data={data.pipeline} />
              </div>
            </div>
          </div>

          {/* Right column: conversion + AI insights */}
          <div className="lg:col-span-3 flex flex-col gap-5">
            {/* Conversion Rate */}
            <div className="glass-card p-5 animate-slide-in delay-2" style={{ opacity: 0 }}>
              <div className="text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>Conversion Rate</div>
              <div className="text-5xl font-bold" style={{ fontFamily: "Syne, sans-serif", color: "var(--text-primary)" }}>
                {data.conversionRate}%
              </div>
              <div className="mt-3 stat-bar w-1/4" style={{ background: "linear-gradient(90deg, #818cf8, #a855f7)" }} />
            </div>

            {/* AI Insights */}
            <div className="glass-card p-5 flex-1 animate-slide-in delay-3" style={{ opacity: 0 }}>
              <div className="flex items-center justify-between mb-3">
                <div className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>AI Insights</div>
                <button style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(200,210,255,0.4)" }}>···</button>
              </div>
              <ul className="space-y-3">
                {data.aiInsights.map((insight, i) => (
                  <li key={i} className="flex gap-2 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    <span className="mt-0.5 w-1 h-1 rounded-full flex-shrink-0" style={{ background: "var(--accent-purple)", boxShadow: "0 0 4px var(--accent-purple)", marginTop: "6px" }} />
                    {insight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ── Recent Leads Table ──────────────── */}
        <div className="glass-card p-5 animate-slide-in delay-4" style={{ opacity: 0 }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold" style={{ color: "var(--text-primary)" }}>Recent Leads</h2>
            <Link href="/leads" className="text-xs font-medium" style={{ color: "var(--accent-purple)", textDecoration: "none" }}>
              View all →
            </Link>
          </div>
          <div className="space-y-2">
            {data.recentLeads.map((lead, i) => (
              <LeadRow key={lead.id} lead={lead} delay={i * 60} />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
