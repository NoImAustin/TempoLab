"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpenText,
  ChartNoAxesCombined,
  ChevronLeft,
  Crosshair,
  Crown,
  Dumbbell,
  Eye,
  EyeOff,
  GitBranch,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Puzzle,
  Scale,
  Settings,
  Swords,
  Target,
  Trophy,
  UploadCloud,
  UserRoundSearch,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/server/actions/auth-actions";
import { cn, initials } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
};

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Play & Scorecard",
    items: [
      { href: "/play", label: "Scorecard Board", icon: Swords },
    ],
  },
  {
    label: "Analyse",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/games", label: "Game Journal", icon: BookOpenText },
      { href: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Improve",
    items: [
      { href: "/repertoire", label: "Opening Repertoire", icon: GitBranch },
      { href: "/profile", label: "Chess Profile", icon: UserRoundSearch },
      { href: "/weaknesses", label: "Weaknesses", icon: Crosshair },
      { href: "/weaknesses-puzzles", label: "Weakness Puzzles", icon: Target },
      { href: "/puzzles", label: "Puzzle Training", icon: Puzzle },
      { href: "/training", label: "Training Center", icon: Dumbbell },
    ],
  },
  {
    label: "Learn",
    items: [
      { href: "/learn/basics", label: "Basics", icon: BookOpenText },
      { href: "/learn/tactics", label: "Tactics", icon: Crosshair },
      { href: "/mates", label: "Mates", icon: Crown },
      { href: "/learn/endgame", label: "Endgames", icon: Trophy },
      { href: "/learn/vision", label: "Vision", icon: Eye },
      { href: "/learn/guess", label: "Guess", icon: Target },
      { href: "/learn/judge", label: "Judge It", icon: Scale },
      { href: "/learn/blind", label: "Blindfold", icon: EyeOff },
    ],
  },
  {
    label: "Connect",
    items: [
      { href: "/sync", label: "Custom Sync", icon: UploadCloud },
      { href: "/accounts", label: "Connected Accounts", icon: Link2 },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 overflow-y-auto px-3 pb-4">
      <Link
        href="/sync"
        onClick={onNavigate}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "mb-5 w-full",
          collapsed && "px-0",
        )}
        title="Import games"
      >
        <UploadCloud className="h-3.5 w-3.5 shrink-0" />
        {!collapsed && "Import games"}
      </Link>
      <div className="space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/80">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[12.5px] transition-colors",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-gold/[0.09] text-cream"
                        : "text-muted hover:bg-white/[0.035] hover:text-cream",
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-gold" />
                    )}
                    <item.icon
                      className={cn("h-[16px] w-[16px] shrink-0", active ? "text-gold" : "text-muted/80 group-hover:text-cream/85")}
                      strokeWidth={1.7}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        <div>
          {!collapsed && (
            <p className="mb-1.5 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/80">
              Account
            </p>
          )}
          <Link
            href="/settings"
            onClick={onNavigate}
            title={collapsed ? "Settings" : undefined}
            className={cn(
              "group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[12.5px] transition-colors",
              collapsed && "justify-center px-0",
              isActive(pathname, "/settings")
                ? "bg-gold/[0.09] text-cream"
                : "text-muted hover:bg-white/[0.035] hover:text-cream",
            )}
          >
            {isActive(pathname, "/settings") && (
              <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-gold" />
            )}
            <Settings className="h-[16px] w-[16px] shrink-0 text-muted/80 group-hover:text-cream/85" strokeWidth={1.7} />
            {!collapsed && <span>Settings</span>}
          </Link>
        </div>
      </div>
    </nav>
  );
}

function UserFooter({
  collapsed,
  user,
  onNavigate,
}: {
  collapsed: boolean;
  user: { name: string; email: string };
  onNavigate?: () => void;
}) {
  return (
    <div className={cn("border-t border-line/70 p-3", collapsed && "flex flex-col items-center gap-2")}>
      <Link
        href="/profile"
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2.5 rounded-lg p-1.5 transition hover:bg-white/[0.035]",
          collapsed ? "justify-center" : "w-full",
        )}
        title="Your profile"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-[11px] font-semibold text-gold">
          {initials(user.name)}
        </span>
        {!collapsed && (
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium text-cream">{user.name}</span>
            <span className="block truncate text-[10px] text-muted/70">{user.email}</span>
          </span>
        )}
      </Link>
      <form action={logoutAction} className={cn(!collapsed && "mt-1")}>
        <button
          type="submit"
          className={cn(
            "inline-flex h-8 items-center gap-2 rounded-md px-2 text-[11px] text-muted transition hover:bg-white/[0.04] hover:text-cream",
            collapsed && "w-8 justify-center px-0",
          )}
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          {!collapsed && "Sign out"}
        </button>
      </form>
    </div>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const stored = window.localStorage.getItem("tempolab-sidebar");
    if (stored === "collapsed") setCollapsed(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem("tempolab-sidebar", next ? "collapsed" : "expanded");
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-bg">
      <aside
        className={cn(
          "pointer-events-auto fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line/70 bg-[#0B0C0F] transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]",
        )}
      >
        <div className={cn("flex h-[68px] items-center border-b border-line/60 px-4", collapsed ? "justify-center px-0" : "justify-between")}>
          {collapsed ? (
            <Link href="/dashboard" title="TempoLab" aria-label="TempoLab dashboard">
              <LogoMark />
            </Link>
          ) : (
            <Logo href="/dashboard" />
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-muted/80 transition hover:bg-white/5 hover:text-cream"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
            className="mx-auto mt-2 rounded-md p-1.5 text-muted/80 transition hover:bg-white/5 hover:text-cream"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
        <SidebarNav collapsed={collapsed} />
        <UserFooter collapsed={collapsed} user={user} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
          />
          <div className="relative flex h-full w-[286px] flex-col border-r border-line bg-[#0B0C0F] shadow-soft animate-fade-in">
            <div className="flex h-[64px] items-center justify-between border-b border-line/60 px-4">
              <Logo href="/dashboard" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-muted hover:bg-white/5 hover:text-cream"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
            <UserFooter collapsed={false} user={user} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]")}>
        <header className="sticky top-0 z-30 flex h-[56px] items-center justify-between border-b border-line/60 bg-bg/85 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-raised text-muted"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Logo href="/dashboard" compact className="absolute left-1/2 -translate-x-1/2" />
          <Link
            href="/sync"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Import
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
