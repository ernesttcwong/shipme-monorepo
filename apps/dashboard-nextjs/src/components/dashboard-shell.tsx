"use client";

import { Zoi3Wordmark } from "@/components/brand/zoi3-wordmark";
import type { Profile } from "@/dao/models/profile";
import { demoTenant } from "@/lib/demo-data";
import {
  Bell,
  BookOpen,
  CircleDollarSign,
  ClipboardCheck,
  Gauge,
  LogOut,
  Menu,
  PackagePlus,
  Search,
  Truck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  count?: number;
};

const userNav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: Gauge },
  { href: "/dashboard/shipments", label: "Shipments", icon: Truck },
  { href: "/dashboard/shipments/new", label: "Create shipment", icon: PackagePlus },
];

const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: Gauge },
  { href: "/admin/orders", label: "Order approvals", icon: ClipboardCheck, count: 3 },
  { href: "/admin/rate-cards", label: "Rate cards", icon: CircleDollarSign },
  { href: "/admin/accounts", label: "Customers", icon: Users },
  { href: "/materials", label: "UI materials", icon: BookOpen },
];

function TenantBrand({ admin }: { admin: boolean }) {
  return (
    <Link href={admin ? "/admin" : "/dashboard"} className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-md bg-primary text-sm font-bold text-on-primary">
        {demoTenant.name.slice(0, 1)}
      </span>
      <span>
        <span className="block text-[15px] font-semibold leading-tight text-ink">{demoTenant.name}</span>
        <span className="block font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted">
          {admin ? "Operations" : "Shipping"}
        </span>
      </span>
    </Link>
  );
}

export function DashboardShell({
  children,
  mode,
  profile,
}: {
  children: ReactNode;
  mode: "user" | "admin";
  profile: Profile;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const admin = mode === "admin";
  const nav = admin ? adminNav : userNav;
  const displayName = profile.display_name ?? profile.username;
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const currentSection = [...nav]
    .reverse()
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    ?.label ?? "Overview";

  function signOut() {
    router.replace(admin ? "/admin/login" : "/login");
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-4">
        <TenantBrand admin={admin} />
        <button onClick={() => setOpen(false)} className="rounded-md p-2 text-muted lg:hidden" aria-label="Close navigation">
          <X size={20} />
        </button>
      </div>
      <nav className="mt-3 flex-1 space-y-0.5 px-2.5" aria-label={`${mode} navigation`}>
        {nav.map((item) => {
          const active = item.href === "/dashboard" || item.href === "/admin"
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 rounded-md border-l-2 px-3 py-2 text-[13px] font-medium transition ${
                active
                  ? "border-primary bg-primary-soft text-ink"
                  : "border-transparent text-muted hover:bg-stone-100 hover:text-ink"
              }`}
            >
              <Icon size={16} className={active ? "text-primary" : "text-stone-400"} />
              <span className="flex-1">{item.label}</span>
              {item.count && (
                <span className="rounded-sm bg-ink px-1.5 py-0.5 font-mono text-[10px] text-white">{item.count}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="m-2.5 flex items-center gap-3 rounded-md border border-line bg-surface p-2.5">
        <div className="grid size-8 place-items-center rounded-md bg-stone-100 font-mono text-[11px] font-semibold text-ink">{initials}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-ink">{displayName}</p>
          <p className="truncate font-mono text-[10px] text-muted">{profile.acct_no ?? profile.email}</p>
        </div>
        <button onClick={signOut} className="rounded p-1 text-stone-400 hover:text-ink" aria-label="Sign out">
          <LogOut size={14} />
        </button>
      </div>
      {admin && (
        <div className="flex items-baseline justify-between border-t border-line px-4 py-3 text-[10px] text-muted">
          <span className="font-mono uppercase tracking-[0.12em]">Console by</span>
          <Zoi3Wordmark className="text-[15px] text-ink" rule={false} />
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 border-r border-line bg-surface lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} aria-label="Close menu overlay" />
          <aside className="relative h-full w-64 bg-surface">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-56">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/95 px-3 backdrop-blur sm:px-5">
          <button onClick={() => setOpen(true)} className="rounded-md border border-line p-2 text-ink lg:hidden" aria-label="Open navigation">
            <Menu size={18} />
          </button>
          <p className="hidden min-w-28 border-r border-line pr-4 text-[13px] font-semibold text-ink sm:block">{currentSection}</p>
          <div className="relative hidden max-w-xs flex-1 sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={15} />
            <input
              className="h-8 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-xs placeholder:text-stone-400 focus:border-primary focus:ring-2 focus:ring-primary-soft"
              placeholder={admin ? "Search orders, AWB, customers…" : "Search shipments or AWB…"}
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden font-mono text-[10.5px] text-muted md:block">{mode === "admin" ? demoTenant.opsDomain : demoTenant.domain}</span>
            <button className="relative rounded-md border border-line bg-surface p-1.5 text-muted hover:text-ink" aria-label="Notifications">
              <Bell size={16} />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1480px] p-3 sm:p-5">{children}</main>
      </div>
    </div>
  );
}
