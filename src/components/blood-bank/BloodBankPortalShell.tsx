"use client";

import React from "react";
import {
  Bell,
  Building2,
  Calendar,
  ClipboardList,
  Droplets,
  LayoutDashboard,
  RefreshCw,
  Settings,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";

export function BloodBankPortalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sessionData } = useAuth();
  const unread = sessionData?.unreadCount ?? 0;
  const bank = sessionData?.bloodBank;

  const navItems: DashboardNavItem[] = [
    {
      href: "/dashboard/blood-bank",
      label: "Dashboard",
      shortLabel: "Home",
      icon: LayoutDashboard,
    },
    {
      href: "/dashboard/blood-bank/inventory",
      label: "Blood Inventory",
      shortLabel: "Inventory",
      icon: Droplets,
    },
    {
      href: "/dashboard/blood-bank/update-stock",
      label: "Update Stock",
      shortLabel: "Stock",
      icon: RefreshCw,
    },
    {
      href: "/dashboard/blood-bank/requests",
      label: "Hospital Requests",
      shortLabel: "Requests",
      icon: ClipboardList,
    },
    {
      href: "/dashboard/blood-bank/camps",
      label: "Donation Camps",
      shortLabel: "Camps",
      icon: Calendar,
    },
    {
      href: "/dashboard/blood-bank/notifications",
      label: "Notifications",
      shortLabel: "Alerts",
      icon: Bell,
      badgeCount: unread,
    },
    {
      href: "/dashboard/blood-bank/profile",
      label: "Blood Bank Profile",
      shortLabel: "Profile",
      icon: Building2,
    },
    {
      href: "/dashboard/blood-bank/settings",
      label: "Settings",
      shortLabel: "Settings",
      icon: Settings,
    },
  ];

  return (
    <DashboardShell
      portalTitle={bank?.bloodBankName ?? "Blood Bank Portal"}
      roleLabel="Blood Bank Portal"
      navItems={navItems}
      verificationStatus={bank?.verificationStatus}
      rejectionReason={bank?.rejectionReason}
    >
      {children}
    </DashboardShell>
  );
}
