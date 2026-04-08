import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const metadata: Metadata = {
  title: "LeadFlow AI — Dashboard",
  description: "AI-Powered Lead Generation & CRM",
};

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/leads", label: "Leads", icon: "leads" },
  { href: "/pipeline", label: "Pipeline", icon: "pipeline" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function NavIcon({ type }: { type: string }) {
  const icons: Record<string, JSX.Element> = {
    dashboard: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
        <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
      </svg>
    ),
    leads: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
    pipeline: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
      </svg>
    ),
    settings: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
      </svg>
    ),
  };
  return icons[type] ?? null;
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen" style={{ background: "var(--bg-deep)", fontFamily: "'DM Sans', sans-serif" }}>

      {/* ── Sidebar ──────────────────────────── */}
      <aside
        className="w-64 flex-shrink-0 flex flex-col py-8 px-4 gap-2"
        style={{
          background: "rgba(8,11,28,0.97)",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(16px)",
          position: "sticky",
          top: 0,
          height: "100vh",
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-3 mb-8">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
            <path d="M14 2C14 2 7 6 4 12C2 16 3 21 7 24C10 26 14 27 14 27C14 27 18 26 21 24C25 21 26 16 24 12C21 6 14 2 14 2Z" fill="url(#sideLogoGrad)" opacity="0.9"/>
            <path d="M14 6L9 11L12 14L9 17L14 22L19 17L16 14L19 11L14 6Z" fill="white" opacity="0.9"/>
            <defs>
              <linearGradient id="sideLogoGrad" x1="4" y1="2" x2="24" y2="27">
                <stop stopColor="#38bdf8"/><stop offset="1" stopColor="#818cf8"/>
              </linearGradient>
            </defs>
          </svg>
          <span
            className="text-lg font-bold"
            style={{
              fontFamily: "Syne, sans-serif",
              background: "linear-gradient(135deg, #38bdf8, #818cf8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            LeadFlow AI
          </span>
        </div>

        {/* Nav items */}
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, icon }) => (
            <Link key={href} href={href} className="nav-item">
              <NavIcon type={icon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* User info */}
        <div
          className="flex items-center gap-3 px-3 py-3 rounded-xl"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
            style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "#fff" }}
          >
            {(session.user?.name ?? session.user?.email ?? "U")[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
              {session.user?.name ?? "User"}
            </div>
            <div className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
              {session.user?.email}
            </div>
          </div>
          <form action="/api/auth/signout" method="POST">
            <button
              type="submit"
              title="Sign out"
              style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(200,210,255,0.35)", padding: "4px" }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </form>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────── */}
      <main className="flex-1 overflow-auto" style={{ background: "var(--bg-deep)" }}>
        {children}
      </main>
    </div>
  );
}
