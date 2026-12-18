"use client";

import React, { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ArrowRight } from "lucide-react";
import { RaktLinkLogo } from "@/components/brand/RaktLinkLogo";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { cn, roleDashboardPath } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About Us" },
  { href: "/find-blood", label: "Find Blood" },
  { href: "/blood-banks", label: "Blood Banks" },
  { href: "/camps", label: "Blood Donation Camps" },
  { href: "/#how-it-works", label: "How It Works" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const menuId = useId();
  const { role, sessionData } = useAuth();
  const dashboardHref = role ? roleDashboardPath(role) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#FECACA] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <RaktLinkLogo href="/" />

        <nav aria-label="Primary" className="flex items-center gap-2">
          {/* Mobile native popover trigger */}
          <button
            type="button"
            popoverTarget={menuId}
            popoverTargetAction="toggle"
            aria-controls={menuId}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#FECACA] bg-white px-3.5 py-2 text-sm font-semibold text-neutral-800 hover:bg-[#FFF5F5] lg:hidden"
          >
            <Menu className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
            <span>Menu</span>
          </button>

          {/* Desktop single-row links */}
          <ul className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const isCurrent =
                item.href === "/"
                  ? pathname === "/"
                  : !item.href.includes("#") && pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      "rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                      isCurrent
                        ? "bg-[#FEE2E2] font-semibold text-[#B91C1C]"
                        : "text-neutral-700 hover:bg-[#FFF5F5] hover:text-[#DC2626]"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Desktop Auth CTAs */}
          <div className="hidden items-center gap-2.5 pl-2 lg:flex">
            {dashboardHref && sessionData?.user ? (
              <Link
                href={dashboardHref}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#B91C1C] transition-colors whitespace-nowrap"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  aria-current={pathname === "/login" ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-xl border border-[#FECACA] bg-white px-4 py-2 text-sm font-semibold text-[#B91C1C] hover:bg-[#FFF5F5] transition-colors whitespace-nowrap"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  aria-current={pathname === "/register" ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#B91C1C] transition-colors whitespace-nowrap"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Popover Menu */}
          <div
            id={menuId}
            popover="auto"
            className="fixed right-4 top-16 m-0 w-[min(86dvw,22rem)] rounded-2xl border border-[#FECACA] bg-white p-4 shadow-2xl lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const isCurrent =
                  item.href === "/"
                    ? pathname === "/"
                    : !item.href.includes("#") && pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => {
                        const el = document.getElementById(menuId) as HTMLElement & {
                          hidePopover?: () => void;
                        };
                        el?.hidePopover?.();
                      }}
                      className={cn(
                        "flex min-h-11 items-center rounded-xl px-3.5 py-2 text-sm font-medium",
                        isCurrent
                          ? "bg-[#FEE2E2] font-semibold text-[#B91C1C]"
                          : "text-neutral-800 hover:bg-[#FFF5F5]"
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#FEE2E2] pt-3">
              {dashboardHref && sessionData?.user ? (
                <Link
                  href={dashboardHref}
                  className="col-span-2 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#FECACA] bg-white px-4 py-2 text-sm font-semibold text-[#B91C1C]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
