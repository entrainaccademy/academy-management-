"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { APP_SHORT_NAME, ACADEMY_NAME } from "@/constants/branding";
import { navigationGroups, canViewNavigationItem } from "@/constants/navigation";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/features/auth/sign-out-button";

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

const COLLAPSIBLE = new Set(["INSIGHTS", "ADMINISTRATION"]);

function Navigation({ user, pathname, compact, onNavigate }) {
  const [open, setOpen] = useState({});
  const toggle = (label, isOpen) => setOpen((current) => ({ ...current, [label]: !isOpen }));
  return <nav aria-label="Staff navigation" className="flex-1 overflow-y-auto px-3 pb-5 pt-4">
    {navigationGroups.map((group) => {
      const items = group.items.filter((item) => canViewNavigationItem(user, item));
      if (!items.length) return null;
      const collapsible = COLLAPSIBLE.has(group.label) && !compact;
      const hasActive = items.some((item) => item.href === pathname);
      const isOpen = !collapsible || (open[group.label] ?? hasActive);
      return <div key={group.label} className="mb-5">
        {compact ? (group.label === "OVERVIEW" ? null : <div className="mx-3 mb-3 border-t border-stone-200" />) : group.label === "OVERVIEW" ? null : collapsible ? <p role="button" tabIndex={0} aria-expanded={isOpen} onClick={() => toggle(group.label, isOpen)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(group.label, isOpen); } }} className="mb-2 flex cursor-pointer items-center justify-between px-3 text-[10px] font-bold tracking-[0.14em] text-stone-400">{group.label}<ChevronDown size={12} aria-hidden="true" className={cn("transition-transform", isOpen && "rotate-180")} /></p> : <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.14em] text-stone-400">{group.label}</p>}
        <div className={cn("space-y-0.5", !isOpen && "hidden")}>
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.href === pathname || (item.href === "/staff/batches" && pathname.startsWith("/staff/batches/"));
            const base = cn("group flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors", compact && "justify-center px-2", active ? "bg-[#fff1e7] text-[#c2410c]" : "text-stone-600");
            if (!item.available) return <div key={item.label} aria-disabled="true" title={`${item.label} is being prepared`} className={cn(base, "cursor-not-allowed opacity-55")}><Icon size={18} strokeWidth={1.75} aria-hidden="true" />{!compact && <><span className="flex-1">{item.label}</span><span className="text-[10px] text-stone-400">Soon</span></>}</div>;
            return <Link key={item.label} href={item.href} onClick={onNavigate} aria-label={compact ? item.label : undefined} aria-current={active ? "page" : undefined} title={compact ? item.label : undefined} className={cn(base, !active && "hover:bg-stone-100 hover:text-stone-900")}><Icon size={18} strokeWidth={1.8} aria-hidden="true" />{!compact && <><span className="flex-1">{item.label}</span>{active && <ChevronRight size={14} aria-hidden="true" />}</>}</Link>;
          })}
        </div>
      </div>;
    })}
  </nav>;
}

function Sidebar({ user, pathname, compact, onToggle, onNavigate, mobile = false }) {
  return <div className="flex h-full flex-col bg-[#ffffff]">
    <div className={cn("flex h-[73px] items-center border-b border-stone-200 px-5", compact ? "justify-center px-2" : "justify-between")}>
      <Link href={user.permissions.includes("*") || user.permissions.includes("dashboard.read") ? "/staff" : "/staff/account"} onClick={onNavigate} className="flex min-w-0 items-center gap-3" aria-label={`${APP_SHORT_NAME} home`}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#c2410c] font-sans text-xl font-semibold text-white">E</span>
        {!compact && <span className="min-w-0"><span className="block truncate text-[14px] font-semibold tracking-[-0.02em] text-stone-900">{APP_SHORT_NAME}</span><span className="block truncate text-[10px] font-medium tracking-[0.06em] text-stone-500">ACADEMY MANAGEMENT</span></span>}
      </Link>
      {!compact && !mobile && <button type="button" onClick={onToggle} aria-label="Collapse sidebar" title="Collapse sidebar" className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-primary"><PanelLeftClose size={17} /></button>}
      {mobile && <button type="button" onClick={onNavigate} aria-label="Close menu" className="rounded-md p-1.5 text-stone-600 hover:bg-stone-100"><X size={20} /></button>}
    </div>
    <Navigation user={user} pathname={pathname} compact={compact} onNavigate={onNavigate} />
    <div className={cn("border-t border-stone-200 p-3", compact && "px-2")}>
      <details className="group relative">
        <summary className={cn("flex cursor-pointer list-none items-center gap-3 rounded-lg p-2 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden", compact && "justify-center")} title={compact ? user.fullName : undefined}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff1e7] text-xs font-bold text-primary">{initials(user.fullName)}</span>
          {!compact && <><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-stone-800">{user.fullName}</span><span className="block truncate text-[11px] text-stone-500">{user.email}</span></span><ChevronDown size={14} className="shrink-0 text-stone-400 transition-transform group-open:rotate-180" aria-hidden="true" /></>}
        </summary>
        <div className={cn("absolute bottom-full z-50 mb-2 w-60 rounded-xl border border-stone-200 bg-white p-2 shadow-lg", compact ? "left-0" : "inset-x-0 w-auto")}>
          <Link href="/staff/account" onClick={onNavigate} className="block rounded-md px-3 py-2 text-sm text-stone-700 hover:bg-stone-50">My account</Link>
          <Link href="/change-password" onClick={onNavigate} className="block rounded-md px-3 py-2 text-sm text-stone-700 hover:bg-stone-50">Change password</Link>
          <div className="border-t border-stone-100 p-2"><SignOutButton /></div>
        </div>
      </details>
    </div>
  </div>;
}

export function StaffShell({ user, children }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentItem = navigationGroups.flatMap((group) => group.items).find((item) => item.href === pathname || (item.href === "/staff/batches" && pathname.startsWith("/staff/batches/")));
  const pageTitle = currentItem?.label || "Workspace";

  return <div className="flex h-screen overflow-hidden bg-[#faf9f7]">
    <aside className={cn("sticky top-0 hidden h-screen shrink-0 border-r border-stone-200 md:block", collapsed ? "w-[76px]" : "w-[252px]")}>
      <Sidebar user={user} pathname={pathname} compact={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      {collapsed && <button type="button" onClick={() => setCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar" className="absolute bottom-20 left-1/2 -translate-x-1/2 rounded-md p-2 text-stone-500 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-primary"><PanelLeftOpen size={17} /></button>}
    </aside>
    {mobileOpen && <div className="fixed inset-0 z-50 md:hidden"><button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-stone-950/40" /><aside className="relative h-full w-[280px] border-r border-stone-200 shadow-xl"><Sidebar user={user} pathname={pathname} compact={false} mobile onNavigate={() => setMobileOpen(false)} /></aside></div>}
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="z-30 shrink-0 flex h-[73px] items-center justify-between gap-4 border-b border-stone-200 bg-white/95 px-5 backdrop-blur-sm sm:px-8">
        <div className="flex min-w-0 items-center gap-3"><button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className="rounded-md p-2 text-stone-600 hover:bg-stone-100 md:hidden"><Menu size={20} /></button><span className="hidden text-sm text-stone-400 sm:inline">Workspace</span><ChevronRight size={14} className="hidden text-stone-300 sm:inline" aria-hidden="true" /><span className="truncate text-sm font-semibold text-stone-800">{pageTitle}</span></div>
        <div className="flex items-center gap-3 sm:gap-5">{(user.permissions.includes("*") || user.permissions.includes("search.use")) && <Link href="/staff/search" className="hidden items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-500 hover:border-stone-300 hover:bg-white lg:flex" title="Search students and records"><Search size={15} aria-hidden="true" /><span>Search records</span></Link>}</div>
      </header>
      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden"><div className="w-full min-w-0 px-6 pb-6 pt-7 sm:px-9">{children}</div></main>
    </div>
  </div>;
}
