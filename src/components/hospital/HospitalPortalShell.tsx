"use client";

import React from "react";
import {
  Bell,
  Building2,
  Calendar,
  ClipboardList,
  Hospital,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Users,
} from "lucide-react";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";

export function HospitalPortalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { sessionData } = useAuth();
  const unread = sessionData?.unreadCount ?? 0;
  const hospital = sessionData?.hospital;

  const navItems: DashboardNavItem[] = [
    {
      href: "/dashboard/hospital",
      label: "Dashboard",
      shortLabel: "Home",
      icon: LayoutDashboard,
    },
    {
      href: "/dashboard/hospital/create-request",
      label: "Create Blood Request",
      shortLabel: "Create",
      icon: PlusCircle,
    },
    {
      href: "/dashboard/hospital/requests",
      label: "Manage Requests",
      shortLabel: "Requests",
      icon: ClipboardList,
    },
    {
      href: "/dashboard/hospital/donors",
      label: "Find Donors",
      shortLabel: "Donors",
      icon: Users,
    },
    {
      href: "/dashboard/hospital/blood-banks",
      label: "Blood Bank Directory",
      shortLabel: "Banks",
      icon: Building2,
    },
    {
      href: "/dashboard/hospital/camps",
      label: "Blood Donation Camps",
      shortLabel: "Camps",
      icon: Calendar,
    },
    {
      href: "/dashboard/hospital/notifications",
      label: "Notifications",
      shortLabel: "Alerts",
      icon: Bell,
      badgeCount: unread,
    },
    {
      href: "/dashboard/hospital/profile",
      label: "Hospital Profile",
      shortLabel: "Profile",
      icon: Hospital,
    },
    {
      href: "/dashboard/hospital/settings",
      label: "Settings",
      shortLabel: "Settings",
      icon: Settings,
    },
  ];

  return (
    <DashboardShell
      portalTitle={hospital?.hospitalName ?? "Hospital Portal"}
      roleLabel="Hospital Portal"
      navItems={navItems}
      verificationStatus={hospital?.verificationStatus}
      rejectionReason={hospital?.rejectionReason}
    >
      {children}
    </DashboardShell>
  );
}
