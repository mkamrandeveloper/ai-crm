"use client";
// components/Sidebar.tsx
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  Kanban,
  Settings,
  LogOut,
  Zap,
  ChevronRight,
  Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/pipeline", label: "Pipeline", icon: Kanban },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const initials = session?.user?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) ?? "??";

  return (
    <aside className="flex flex-col w-64 min-h-screen border-r border-white/[0.06]" style={{ background: "rgba(6, 8, 20, 0.97)", backdropFilter: "blur(20px)" }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/[0.06]">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-glow">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-display font-bold text-white leading-tight tracking-tight">LeadFlow</p>
          <p className="text-[11px] text-slate-500 leading-tight">AI CRM Platform</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1">
        <p className="px-3 mb-3 text-[10px] font-semibold text-slate-600 uppercase tracking-widest">
          Workspace
        </p>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                  active
                    ? "bg-gradient-to-r from-blue-600/20 to-indigo-600/10 text-white border border-indigo-500/20 shadow-sm"
                    : "text-slate-500 hover:bg-white/[0.04] hover:text-slate-200"
                )}
              >
                <Icon className={cn("w-[18px] h-[18px] flex-shrink-0 transition-colors", active ? "text-blue-400" : "text-slate-600 group-hover:text-slate-400")} />
                {label}
                {active && <ChevronRight className="ml-auto w-3.5 h-3.5 text-indigo-400/60" />}
              </div>
            </Link>
          );
        })}

        <div className="pt-5">
          <p className="px-3 mb-3 text-[10px] font-semibold text-slate-600 uppercase tracking-widest">
            Automation
          </p>
          <Link href="/settings#workflows">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-white/[0.04] hover:text-slate-200 transition-all duration-200 cursor-pointer group">
              <Zap className="w-[18px] h-[18px] flex-shrink-0 text-slate-600 group-hover:text-slate-400" />
              Workflows
              <Badge className="ml-auto text-[10px] bg-indigo-500/15 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/15 px-2 py-0">
                AI
              </Badge>
            </div>
          </Link>
        </div>
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.03] transition-colors">
          <Avatar className="w-8 h-8">
            <AvatarFallback className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-200 truncate">
              {session?.user?.name || "User"}
            </p>
            <p className="text-[11px] text-slate-600 truncate">
              {session?.user?.email}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-slate-600 hover:text-red-400 hover:bg-red-500/10 w-8 h-8"
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
