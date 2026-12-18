"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ClipboardList,
  Droplets,
  PackageX,
  RefreshCw,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { CardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  InventoryStatusBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";
import { BLOOD_GROUPS, formatRelativeTime } from "@/lib/utils";

export default function BloodBankDashboardPage() {
  const { sessionToken } = useAuth();
  const data = useQuery(
    api.bloodBank.getBloodBankDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  return (
    <BloodBankPortalShell>
      {!data ? (
        <div className="space-y-6">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Overview Header */}
          <div className="flex flex-col gap-4 rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                Blood Bank Inventory &amp; Dispatch
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-neutral-900">
                {data.bloodBank.bloodBankName}
              </h1>
              <p className="mt-1 text-xs text-neutral-600">
                Licence: {data.bloodBank.licenseNumber} • {data.bloodBank.operatingHours}
              </p>
            </div>
            <Link
              href="/dashboard/blood-bank/update-stock"
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white hover:bg-[#B91C1C]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Update Stock</span>
            </Link>
          </div>

          {/* Stats Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <Droplets className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-3xl font-extrabold text-neutral-900">
                {data.stats.totalAvailableUnits}
              </p>
              <p className="text-xs font-medium text-neutral-600">
                Total Available Units ({data.stats.totalReservedUnits} reserved)
              </p>
            </div>
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
              <p className="mt-2 text-3xl font-extrabold text-amber-700">
                {data.stats.lowStockCount}
              </p>
              <p className="text-xs font-medium text-neutral-600">
                Low-Stock Items
              </p>
            </div>
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <PackageX className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-3xl font-extrabold text-[#DC2626]">
                {data.stats.outOfStockCount}
              </p>
              <p className="text-xs font-medium text-neutral-600">
                Out-of-Stock Items
              </p>
            </div>
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <ClipboardList className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-3xl font-extrabold text-neutral-900">
                {data.stats.pendingHospitalRequests}
              </p>
              <p className="text-xs font-medium text-neutral-600">
                Incoming Hospital Requests
              </p>
            </div>
          </div>

          {/* Blood Group-wise Snapshot */}
          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#FEE2E2] pb-4">
              <h2 className="text-lg font-extrabold text-neutral-900">
                Blood Group-Wise Stock Summary
              </h2>
              <Link
                href="/dashboard/blood-bank/inventory"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626] hover:underline"
              >
                <span>Open 8-Group Cards</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {BLOOD_GROUPS.map((bg) => {
                const rows = data.inventory.filter((i) => i.bloodGroup === bg);
                const units = rows.reduce((s, r) => s + r.availableUnits, 0);
                const status =
                  units <= 0 ? "out_of_stock" : units <= 5 ? "low_stock" : "available";
                return (
                  <div
                    key={bg}
                    className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/50 p-3 text-center"
                  >
                    <BloodGroupBadge bloodGroup={bg} size="sm" />
                    <p className="mt-2 text-xl font-extrabold text-neutral-900">
                      {units}
                    </p>
                    <div className="mt-1 flex justify-center">
                      <InventoryStatusBadge status={status} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bottom 2-col: Incoming Hospital Requests & Upcoming Camps */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-neutral-900">
                  Incoming Hospital Requests
                </h2>
                <Link
                  href="/dashboard/blood-bank/requests"
                  className="text-xs font-bold text-[#DC2626] hover:underline"
                >
                  Manage
                </Link>
              </div>
              {data.incomingRequests.length === 0 ? (
                <p className="mt-4 text-xs text-neutral-500">
                  No incoming hospital requests yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.incomingRequests.slice(0, 4).map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/50 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-neutral-900">
                          {r.hospitalName}
                        </p>
                        <p className="text-neutral-600">
                          {r.units}u {r.bloodGroup} {r.component}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <UrgencyBadge urgency={r.urgency as never} />
                        <span className="rounded-full bg-white border border-[#FECACA] px-2.5 py-0.5 font-semibold capitalize text-[#B91C1C]">
                          {r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-neutral-900">
                  <Calendar className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span>Upcoming Camps &amp; Recent Updates</span>
                </h2>
                <Link
                  href="/dashboard/blood-bank/camps"
                  className="text-xs font-bold text-[#DC2626] hover:underline"
                >
                  Publish Camp
                </Link>
              </div>
              <div className="mt-4 space-y-2.5">
                {data.camps.slice(0, 3).map((c) => (
                  <div
                    key={c._id}
                    className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/50 p-3 text-xs"
                  >
                    <p className="font-bold text-neutral-900">{c.campName}</p>
                    <p className="text-neutral-600">
                      {c.campDate} • {c.venue}, {c.city}
                    </p>
                  </div>
                ))}
                {data.inventory.slice(0, 2).map((inv) => (
                  <p key={inv._id} className="text-[11px] text-neutral-500">
                    Updated {inv.bloodGroup} {inv.component}: {inv.availableUnits}u available (
                    {formatRelativeTime(inv.updatedAt)})
                  </p>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </BloodBankPortalShell>
  );
}
