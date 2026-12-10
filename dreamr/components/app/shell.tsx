"use client";

import { Award, BarChart3, Bot, ChevronLeft, ChevronRight, Dumbbell, House, LogOut, MoonStar, Settings, Sprout, Target, User, CircleCheck, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { config } from "@/lib/config";
import { cx } from "@/lib/cx";
import { supabaseBrowser } from "@/lib/supabase";
import { useDreamr } from "./provider";
import { Reminders } from "./reminders";

const PRIMARY = [
  { href: "/app", label: "Today", icon: House },
  { href: "/app/train", label: "Train", icon: Dumbbell },
  { href: "/app/recover", label: "Recover", icon: MoonStar },
  { href: "/app/grow", label: "Grow", icon: Sprout },
  { href: "/app/progress", label: "Progress", icon: BarChart3 },
];

const SECONDARY = [
  { href: "/app/checkin", label: "Check-in", icon: CircleCheck },
  { href: "/app/goals", label: "Goals & challenges", icon: Target },
  { href: "/app/achievements", label: "Achievements", icon: Award },
  { href: "/app/coach", label: "Dreamr Coach", icon: Bot },
];

const MENU = [
  { href: "/app/profile", label: "Profile", icon: User },
  { href: "/app/achievements", label: "Achievements", icon: Award },
  { href: "/app/goals", label: "Goals & challenges", icon: Target },
  { href: "/app/coach", label: "Dreamr Coach", icon: Bot },
  { href: "/app/membership", label: "Membership", icon: Star },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

const isActive = (path: string, href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { profile, mode } = useDreamr();
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("dreamr:sidebar") === "collapsed");
  }, []);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("dreamr:sidebar", next ? "collapsed" : "open");
  };
  const nightMode = path.startsWith("/app/recover");

  return (
    <div className={cx("min-h-dvh", nightMode && "bg-[radial-gradient(1200px_600px_at_70%_-10%,color-mix(in_srgb,var(--blue)_16%,transparent),transparent)]")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-purple focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className={cx("fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-surface/80 backdrop-blur transition-[width] duration-200 lg:flex", collapsed ? "w-[76px]" : "w-64")}>
        <div className={cx("flex h-16 items-center px-4", collapsed ? "justify-center" : "justify-between")}>
          <Link href="/app" aria-label="Dreamr, Today">{collapsed ? <LogoMark /> : <Logo />}</Link>
          {!collapsed && (
            <button className="btn btn-quiet btn-icon !min-h-9 !min-w-9" onClick={toggle} aria-label="Collapse sidebar">
              <ChevronLeft size={18} />
            </button>
          )}
        </div>
        {collapsed && (
          <button className="btn btn-quiet btn-icon mx-auto mb-2 !min-h-9 !min-w-9" onClick={toggle} aria-label="Expand sidebar">
            <ChevronRight size={18} />
          </button>
        )}
        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Main">
          {PRIMARY.map((n) => (
            <NavItem key={n.href} {...n} active={isActive(path, n.href)} collapsed={collapsed} />
          ))}
          <div className="my-3 h-px bg-line" />
          {SECONDARY.map((n) => (
            <NavItem key={n.href} {...n} active={isActive(path, n.href)} collapsed={collapsed} />
          ))}
        </nav>
        <div className="p-3">
          <NavItem href="/app/settings" label="Settings" icon={Settings} active={isActive(path, "/app/settings")} collapsed={collapsed} />
        </div>
      </aside>

      <div className={cx("transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line-soft bg-bg/80 px-4 backdrop-blur sm:px-6">
          <Link href="/app" className="lg:hidden" aria-label="Dreamr, Today">
            <Logo />
          </Link>
          <div className="hidden lg:block">
            {mode === "local" && <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">Local mode: data stays in this browser</span>}
          </div>
          <div className="flex items-center gap-2">
            <Link href="/app/checkin" className="btn btn-quiet btn-sm hidden sm:inline-flex">
              <CircleCheck size={16} /> Check-in
            </Link>
            <ProfileMenu name={profile.display_name} />
          </div>
        </header>
        {mode === "local" && (
          <div className="border-b border-line-soft px-4 py-2 text-center text-xs text-muted lg:hidden">Local mode: your data stays in this browser.</div>
        )}
        <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 backdrop-blur lg:hidden" aria-label="Main">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {PRIMARY.map((n) => {
            const active = isActive(path, n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? "page" : undefined} className={cx("flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-text" : "text-muted")}>
                  <span className={cx("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-purple-soft text-purple")}>
                    <n.icon size={20} />
                  </span>
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <Reminders />
    </div>
  );
}

function NavItem({ href, label, icon: Icon, active, collapsed }: { href: string; label: string; icon: typeof House; active: boolean; collapsed: boolean }) {
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={cx("flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition", active ? "bg-purple-soft text-text" : "text-muted hover:bg-raised hover:text-text", collapsed && "justify-center px-0")}
    >
      <Icon size={20} className={active ? "text-purple" : ""} />
      {!collapsed && label}
    </Link>
  );
}

function ProfileMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const signOut = async () => {
    await supabaseBrowser().auth.signOut();
    window.location.href = "/";
  };
  return (
    <div className="relative" ref={ref}>
      <button className="grid size-10 place-items-center rounded-full bg-purple text-sm font-semibold text-white" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Profile menu">
        {(name || "?").slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div role="menu" className="animate-pop absolute right-0 top-12 w-60 rounded-2xl border border-line bg-surface p-2 shadow-2xl">
          <p className="truncate px-3 py-2 text-sm font-semibold">{name || "You"}</p>
          {MENU.map((m) => (
            <Link key={m.href} role="menuitem" href={m.href} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-raised">
              <m.icon size={18} className="text-muted" /> {m.label}
            </Link>
          ))}
          {config.cloud && (
            <button role="menuitem" onClick={() => void signOut()} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm hover:bg-raised">
              <LogOut size={18} className="text-muted" /> Sign out
            </button>
          )}
        </div>
      )}
    </div>
  );
}
