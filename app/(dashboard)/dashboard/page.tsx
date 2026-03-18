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
  color = "blue",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: any;
  trend?: number;
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
            {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
          </div>
          <div className={`p-2.5 rounded-xl ${colorMap[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-3 text-xs text-emerald-600">
            <ArrowUpRight className="w-3 h-3" />
            <span>{trend > 0 ? `+${trend}` : trend} this week</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActivityFeed({ activities }: { activities: any[] }) {
  const iconMap: Record<string, { icon: string; color: string }> = {
    lead_created: { icon: "👤", color: "bg-blue-50" },
    ai_qualified: { icon: "🤖", color: "bg-purple-50" },
    email_sent: { icon: "📧", color: "bg-green-50" },
    whatsapp_sent: { icon: "💬", color: "bg-emerald-50" },
    status_changed: { icon: "🔄", color: "bg-amber-50" },
    note_added: { icon: "📝", color: "bg-slate-50" },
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
        const meta = iconMap[a.type] || { icon: "⚡", color: "bg-slate-50" };
        return (
          <div key={a.id} className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${meta.color}`}>
              {meta.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-700 truncate">
                {a.lead?.name || "Unknown Lead"}
              </p>
              <p className="text-xs text-slate-500 truncate">{getDetail(a)}</p>
            </div>
            <span className="text-xs text-slate-400 flex-shrink-0">
              {new Date(a.createdAt).toLocaleDateString()}
            </span>
          </div>
        );
      })}
    </div>
  );
}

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
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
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
    { name: "Hot", value: stats.leadsByCategory?.Hot || 0, icon: Flame, color: "text-red-500" },
    { name: "Warm", value: stats.leadsByCategory?.Warm || 0, icon: Thermometer, color: "text-amber-500" },
    { name: "Cold", value: stats.leadsByCategory?.Cold || 0, icon: Snowflake, color: "text-blue-500" },
  ];

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Your lead generation overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Leads"
          value={stats.totalLeads}
          icon={Users}
          trend={stats.newLeadsThisWeek}
          subtitle="All time"
          color="blue"
        />
        <StatCard
          title="Conversion Rate"
          value={`${stats.conversionRate}%`}
          icon={TrendingUp}
          subtitle="Leads → Converted"
          color="green"
        />
        <StatCard
          title="Avg AI Score"
          value={`${stats.avgScore}/100`}
          icon={Target}
          subtitle="Qualification average"
          color="purple"
        />
        <StatCard
          title="New This Week"
          value={stats.newLeadsThisWeek}
          icon={Zap}
          subtitle="Last 7 days"
          color="amber"
        />
      </div>

      {/* Category heat pills */}
      <div className="grid grid-cols-3 gap-4">
        {categoryData.map(({ name, value, icon: Icon, color }) => (
          <Card key={name}>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-3">
                <Icon className={`w-6 h-6 ${color}`} />
                <div>
                  <p className="text-2xl font-bold text-slate-900">{value}</p>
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
        <Card>
          <CardHeader>
            <CardTitle>Lead Trend</CardTitle>
            <CardDescription>New leads and conversions over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={stats.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={2} dot={false} name="Total Leads" />
                <Line type="monotone" dataKey="converted" stroke="#10b981" strokeWidth={2} dot={false} name="Converted" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Leads by source */}
        <Card>
          <CardHeader>
            <CardTitle>Leads by Source</CardTitle>
            <CardDescription>Where your leads are coming from</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={sourceChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={70} />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Leads" />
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
                  <Pie data={statusChartData} dataKey="value" cx="50%" cy="50%" outerRadius={70} innerRadius={40}>
                    {statusChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {statusChartData.map((s) => (
                  <div key={s.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ background: s.fill }} />
                    <span className="text-slate-600">{s.name}</span>
                    <span className="ml-auto font-semibold text-slate-900">{s.value}</span>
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
              <p className="text-sm text-slate-400 text-center py-8">No activity yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
