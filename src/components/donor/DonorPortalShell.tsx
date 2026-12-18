"use client";

import React from "react";
import {
  Bell,
  Building2,
  Calendar,
  Droplets,
  HeartHandshake,
  History,
  LayoutDashboard,
  Search,
  Settings,
  User,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";

export function DonorPortalShell({ children }: { children: React.ReactNode }) {
  const { sessionData } = useAuth();
  const unread = sessionData?.unreadCount ?? 0;

  const navItems: DashboardNavItem[] = [
    {
      href: "/dashboard/donor",
      label: "Dashboard",
      shortLabel: "Home",
      icon: LayoutDashboard,
    },
    {
      href: "/dashboard/donor/find-blood",
      label: "Find Blood",
      shortLabel: "Find",
      icon: Search,
    },
    {
      href: "/dashboard/donor/requests",
      label: "Blood Requests",
      shortLabel: "Requests",
      icon: HeartHandshake,
    },
    {
      href: "/dashboard/donor/blood-banks",
      label: "Nearby Blood Banks",
      shortLabel: "Banks",
      icon: Building2,
    },
    {
      href: "/dashboard/donor/camps",
      label: "Donation Camps",
      shortLabel: "Camps",
      icon: Calendar,
    },
    {
      href: "/dashboard/donor/notifications",
      label: "Notifications",
      shortLabel: "Alerts",
      icon: Bell,
      badgeCount: unread,
    },
    {
      href: "/dashboard/donor/history",
      label: "Donation History",
      shortLabel: "History",
      icon: History,
    },
    {
      href: "/dashboard/donor/profile",
      label: "My Profile",
      shortLabel: "Profile",
      icon: User,
    },
    {
      href: "/dashboard/donor/settings",
      label: "Settings",
      shortLabel: "Settings",
      icon: Settings,
    },
  ];

  return (
    <DashboardShell
      portalTitle="User / Donor Portal"
      roleLabel="Donor & Patient Account"
      navItems={navItems}
    >
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-white px-4 py-2 text-xs text-neutral-600">
        <Droplets className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
        <span>
          Medical eligibility is always determined by authorized medical professionals on-site. Never engage in direct person-to-person transfusions.
        </span>
      </div>
      {children}
    </DashboardShell>
  );
}
