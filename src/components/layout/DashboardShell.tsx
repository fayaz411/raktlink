"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { RaktLinkLogo } from "@/components/brand/RaktLinkLogo";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";

export interface DashboardNavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  badgeCount?: number;
}

interface DashboardShellProps {
  portalTitle: string;
  roleLabel: string;
  navItems: DashboardNavItem[];
  verificationStatus?: "pending" | "verified" | "rejected";
  rejectionReason?: string;
  children: React.ReactNode;
}

export function DashboardShell({
  portalTitle,
  roleLabel,
  navItems,
  verificationStatus,
  rejectionReason,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { sessionData, signOut } = useAuth();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = sessionData?.unreadCount ?? 0;
  const user = sessionData?.user;

  const handleLogout = async () => {
    await signOut();
    toast({
      title: "Signed out",
      description: "You have been safely signed out of RaktLink.",
      variant: "info",
    });
    router.push("/login");
  };

  // Show up to 4 primary items in mobile bottom bar + Menu trigger
  const mobileBottomItems = navItems.slice(0, 4);

  return (
    <div className="min-h-dvh bg-[#FFF5F5] flex flex-col lg:flex-row">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label={`${portalTitle} sidebar`}
        className={cn(
          "hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-dvh border-r border-[#FECACA] bg-white transition-all duration-200 shrink-0",
          collapsed ? "w-20" : "w-68"
        )}
      >
        <div className="flex items-center justify-between border-b border-[#FEE2E2] px-4 py-4">
          {collapsed ? (
            <Link href="/" className="mx-auto" aria-label="RaktLink Home">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#DC2626] text-sm font-extrabold text-white">
                RL
              </span>
            </Link>
          ) : (
            <RaktLinkLogo href="/" size="sm" />
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FEE2E2] text-neutral-600 hover:bg-[#FFF5F5] hover:text-[#DC2626]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {!collapsed ? (
          <div className="border-b border-[#FEE2E2] px-4 py-3 bg-[#FFF5F5]/60">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B91C1C]">
              {roleLabel}
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-neutral-900">
              {user?.name ?? "Loading..."}
            </p>
            <p className="truncate text-xs text-neutral-500">
              {user?.city ?? ""}
            </p>
          </div>
        ) : null}

        <nav aria-label="Portal navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isExact = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isExact ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isExact
                    ? "bg-[#DC2626] text-white shadow-sm"
                    : "text-neutral-700 hover:bg-[#FFF5F5] hover:text-[#B91C1C]",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed ? (
                  <span className="flex-1 truncate">{item.label}</span>
                ) : null}
                {!collapsed && item.badgeCount && item.badgeCount > 0 ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      isExact
                        ? "bg-white text-[#DC2626]"
                        : "bg-[#FEE2E2] text-[#B91C1C]"
                    )}
                  >
                    {item.badgeCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#FEE2E2] p-3 pb-14 lg:pb-6">
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "flex w-full min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-red-50 hover:text-[#DC2626] transition-colors",
              collapsed && "justify-center px-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Logout</span> : null}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#FECACA] bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <RaktLinkLogo href="/" size="sm" />
            </div>
            <div className="hidden lg:block min-w-0">
              <h2 className="truncate text-base font-bold text-neutral-900">
                {portalTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {verificationStatus ? (
              <span
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                  verificationStatus === "verified"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : verificationStatus === "rejected"
                      ? "bg-red-50 text-[#B91C1C] border border-red-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                )}
              >
                {verificationStatus === "verified" ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="capitalize">{verificationStatus} Account</span>
              </span>
            ) : null}

            {navItems.find((n) => n.label === "Notifications") ? (
              <Link
                href={
                  navItems.find((n) => n.label === "Notifications")?.href ?? "#"
                }
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-neutral-700 hover:bg-[#FFF5F5] hover:text-[#DC2626]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </Link>
            ) : null}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open full portal menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FECACA] bg-white text-neutral-700 hover:bg-[#FFF5F5] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Verification Warning Banner if Pending or Rejected */}
        {verificationStatus && verificationStatus !== "verified" ? (
          <div
            role="status"
            className="mx-4 mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:mx-6"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  {verificationStatus === "pending"
                    ? "Account Verification Pending"
                    : "Account Verification Rejected"}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  {verificationStatus === "pending"
                    ? "Your facility registration is currently under administrator review. Emergency broadcasts and official inventory publishing are enabled once verified."
                    : `Verification was declined${rejectionReason ? `: ${rejectionReason}` : "."} Please update your documents in Profile or contact support.`}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <main id="main-content" className="flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Mobile Full Slide-over Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-neutral-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-[min(84dvw,20rem)] flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#FEE2E2] px-4 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                  {roleLabel}
                </p>
                <p className="text-sm font-bold text-neutral-900">
                  {user?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close portal menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FEE2E2] text-neutral-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile full navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isExact = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={isExact ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      isExact
                        ? "bg-[#DC2626] text-white"
                        : "text-neutral-800 hover:bg-[#FFF5F5]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{item.label}</span>
                    {item.badgeCount && item.badgeCount > 0 ? (
                      <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-xs font-bold text-[#B91C1C]">
                        {item.badgeCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[#FEE2E2] p-3 pb-14 lg:pb-6">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#DC2626] hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[#FECACA] bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const isExact = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isExact ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                  isExact ? "text-[#DC2626] font-bold" : "text-neutral-600"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate max-w-full">
                  {item.shortLabel ?? item.label}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-neutral-600"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
