"use client";
// app/(dashboard)/dashboard/page.tsx
import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import {
  Users, TrendingUp, Target, Zap, ArrowUpRight, Flame, Thermometer, Snowflake,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { DashboardStats } from "@/types";

const CATEGORY_COLORS: Record<string, string> = {
  Hot: "#ef4444",
  Warm: "#f59e0b",
  Cold: "#3b82f6",
};

const STATUS_COLORS: Record<string, string> = {
  new: "#6366f1",
  contacted: "#3b82f6",
  qualified: "#f59e0b",
  converted: "#10b981",
  lost: "#6b7280",
};

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentClass = "stat-accent-blue",
  iconBg = "from-blue-600/20 to-blue-500/10",
  iconColor = "text-blue-400",
  delay = "delay-1"
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: any;
  trend?: number;
  accentClass?: string;
  iconBg?: string;
  iconColor?: string;
  delay?: string;
}) {
  return (
    <Card className={`${accentClass} animate-slide-up ${delay}`}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-400">{title}</p>
            <p className="text-3xl font-display font-bold text-white mt-1">{value}</p>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
          <div className={`p-2.5 rounded-xl bg-gradient-to-br ${iconBg} border border-white/[0.06]`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        </div>
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-3 text-xs text-emerald-400">
            <ArrowUpRight className="w-3 h-3" />
            <span>{trend > 0 ? `+${trend}` : trend} this week</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActivityFeed({ activities }: { activities: any[] }) {
  const iconMap: Record<string, { icon: string; bg: string }> = {
    lead_created: { icon: "👤", bg: "bg-blue-500/15" },
    ai_qualified: { icon: "🤖", bg: "bg-purple-500/15" },
    email_sent: { icon: "📧", bg: "bg-green-500/15" },
    whatsapp_sent: { icon: "💬", bg: "bg-emerald-500/15" },
    status_changed: { icon: "🔄", bg: "bg-amber-500/15" },
    note_added: { icon: "📝", bg: "bg-slate-500/15" },
  };

  const getDetail = (a: any) => {
    if (typeof a.data === 'object' && a.data) {
      if (a.data.summary) return a.data.summary;
      if (a.data.from && a.data.to) return `${a.data.from} → ${a.data.to}`;
      if (a.data.source) return `Source: ${a.data.source}`;
    }
    return a.type?.replace(/_/g, ' ') || 'Activity';
  };

  return (
    <div className="space-y-3">
      {activities.slice(0, 8).map((a) => {
        const meta = iconMap[a.type] || { icon: "⚡", bg: "bg-slate-500/15" };
        return (
          <div key={a.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-white/[0.03] transition-colors">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${meta.bg}`}>
              {meta.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">
                {a.lead?.name || "Unknown Lead"}
              </p>
              <p className="text-xs text-slate-500 truncate">{getDetail(a)}</p>
            </div>
            <span className="text-xs text-slate-600 flex-shrink-0">
              {new Date(a.createdAt).toLocaleDateString()}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const darkTooltipStyle = {
  contentStyle: {
    background: 'rgba(14, 18, 40, 0.95)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '12px',
    color: '#e2e8f0',
    fontSize: '12px',
    backdropFilter: 'blur(20px)',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)'
  },
  itemStyle: { color: '#94a3b8' },
  labelStyle: { color: '#f1f5f9', fontWeight: 600, marginBottom: 4 }
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => { if (d.success) setStats(d.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!stats) return <div className="p-8 text-slate-500">Failed to load dashboard</div>;

  const statusChartData = Object.entries(stats.leadsByStatus).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
    fill: STATUS_COLORS[name] || "#6b7280",
  }));

  const sourceChartData = Object.entries(stats.leadsBySource).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  const categoryData = [
    { name: "Hot", value: stats.leadsByCategory?.Hot || 0, icon: Flame, color: "text-red-400", bg: "from-red-500/15 to-red-500/5", border: "border-red-500/20" },
    { name: "Warm", value: stats.leadsByCategory?.Warm || 0, icon: Thermometer, color: "text-amber-400", bg: "from-amber-500/15 to-amber-500/5", border: "border-amber-500/20" },
    { name: "Cold", value: stats.leadsByCategory?.Cold || 0, icon: Snowflake, color: "text-blue-400", bg: "from-blue-500/15 to-blue-500/5", border: "border-blue-500/20" },
  ];

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="animate-slide-up">
        <h1 className="text-2xl font-display font-bold text-white">Dashboard</h1>
        <p className="text-slate-500 mt-1">Your lead generation overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Leads" value={stats.totalLeads} icon={Users} trend={stats.newLeadsThisWeek} subtitle="All time" accentClass="stat-accent-blue" iconBg="from-blue-600/20 to-blue-500/10" iconColor="text-blue-400" delay="delay-1" />
        <StatCard title="Conversion Rate" value={`${stats.conversionRate}%`} icon={TrendingUp} subtitle="Leads → Converted" accentClass="stat-accent-green" iconBg="from-emerald-600/20 to-emerald-500/10" iconColor="text-emerald-400" delay="delay-2" />
        <StatCard title="Avg AI Score" value={`${stats.avgScore}/100`} icon={Target} subtitle="Qualification average" accentClass="stat-accent-purple" iconBg="from-purple-600/20 to-purple-500/10" iconColor="text-purple-400" delay="delay-3" />
        <StatCard title="New This Week" value={stats.newLeadsThisWeek} icon={Zap} subtitle="Last 7 days" accentClass="stat-accent-amber" iconBg="from-amber-600/20 to-amber-500/10" iconColor="text-amber-400" delay="delay-4" />
      </div>

      {/* Category heat pills */}
      <div className="grid grid-cols-3 gap-4">
        {categoryData.map(({ name, value, icon: Icon, color, bg, border }, i) => (
          <Card key={name} className={`animate-slide-up delay-${i + 3} ${border}`}>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl bg-gradient-to-br ${bg} border border-white/[0.06]`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-white">{value}</p>
                  <p className="text-sm text-slate-500">{name} Leads</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly trend */}
        <Card className="animate-slide-up delay-5">
          <CardHeader>
            <CardTitle>Lead Trend</CardTitle>
            <CardDescription>New leads and conversions over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={stats.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: 'rgba(255,255,255,0.06)' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: 'rgba(255,255,255,0.06)' }} tickLine={false} />
                <Tooltip {...darkTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
                <Line type="monotone" dataKey="leads" stroke="#6366f1" strokeWidth={2.5} dot={false} name="Total Leads" />
                <Line type="monotone" dataKey="converted" stroke="#34d399" strokeWidth={2.5} dot={false} name="Converted" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Leads by source */}
        <Card className="animate-slide-up delay-6">
          <CardHeader>
            <CardTitle>Leads by Source</CardTitle>
            <CardDescription>Where your leads are coming from</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={sourceChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: 'rgba(255,255,255,0.06)' }} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#94a3b8' }} width={70} axisLine={{ stroke: 'rgba(255,255,255,0.06)' }} tickLine={false} />
                <Tooltip {...darkTooltipStyle} />
                <Bar dataKey="value" fill="url(#barGradient)" radius={[0, 6, 6, 0]} name="Leads" />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#818cf8" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Status pie + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Pipeline Status</CardTitle>
            <CardDescription>Leads by current stage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={statusChartData} dataKey="value" cx="50%" cy="50%" outerRadius={70} innerRadius={40} strokeWidth={0}>
                    {statusChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip {...darkTooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2.5">
                {statusChartData.map((s) => (
                  <div key={s.name} className="flex items-center gap-2.5 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ background: s.fill }} />
                    <span className="text-slate-400">{s.name}</span>
                    <span className="ml-auto font-semibold text-white">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest events across your leads</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentActivity.length > 0 ? (
              <ActivityFeed activities={stats.recentActivity} />
            ) : (
              <p className="text-sm text-slate-600 text-center py-8">No activity yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
