"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  PlusCircle,
  Users,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { CardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";

export default function HospitalDashboardPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.hospital.getHospitalDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const verifyRequest = useMutation(api.hospital.verifyUserSubmittedRequest);

  const handleVerifyPending = async (requestId: string) => {
    if (!sessionToken) return;
    try {
      const res = await verifyRequest({
        sessionToken,
        requestId: requestId as never,
      });
      toast({
        title: "Request verified & broadcast",
        description: `Alerted ${res.notifiedDonorsCount} nearby matching donor(s).`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Verification failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  return (
    <HospitalPortalShell>
      {!data ? (
        <div className="space-y-6">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col gap-4 rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                Hospital Operations Overview
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-neutral-900">
                {data.hospital.hospitalName}
              </h1>
              <p className="mt-1 text-xs text-neutral-600">
                Licence: {data.hospital.licenseNumber} • {data.hospital.address},{" "}
                {data.hospital.city}
              </p>
            </div>
            <Link
              href="/dashboard/hospital/create-request"
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#B91C1C]"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Create Blood Request</span>
            </Link>
          </div>

          {/* 6 KPI Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                label: "Active Blood Requests",
                value: data.stats.activeRequestsCount,
                icon: Activity,
              },
              {
                label: "Critical Blood Requests",
                value: data.stats.criticalRequestsCount,
                icon: AlertTriangle,
                highlight: true,
              },
              {
                label: "Nearby Available Donors",
                value: data.stats.nearbyAvailableDonors,
                icon: Users,
              },
              {
                label: "Accepted Donor Requests",
                value: data.stats.acceptedDonorRequestsCount,
                icon: CheckCircle2,
              },
              {
                label: "Nearby Blood Banks",
                value: data.stats.nearbyBloodBanksCount,
                icon: Building2,
              },
              {
                label: "Completed Requests",
                value: data.stats.completedRequestsCount,
                icon: ClipboardCheck,
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-600">
                      {stat.label}
                    </span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p
                    className={`mt-2 text-3xl font-extrabold ${
                      stat.highlight ? "text-[#DC2626]" : "text-neutral-900"
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Pending User-Submitted Requests Requiring Hospital Verification */}
          {data.requests.some((r) => r.status === "Pending") ? (
            <section className="rounded-3xl border border-amber-300 bg-amber-50/70 p-6 shadow-sm">
              <h2 className="text-lg font-extrabold text-neutral-900">
                Pending Patient / User Requests Awaiting Verification
              </h2>
              <p className="mt-1 text-xs text-neutral-700">
                Verify clinical authenticity before notifying nearby consenting donors.
              </p>
              <div className="mt-4 space-y-3">
                {data.requests
                  .filter((r) => r.status === "Pending")
                  .map((req) => (
                    <div
                      key={req._id}
                      className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <BloodGroupBadge bloodGroup={req.bloodGroup} />
                        <div>
                          <p className="text-sm font-bold text-neutral-900">
                            {req.unitsRequired}u {req.component} •{" "}
                            <UrgencyBadge urgency={req.urgency} />
                          </p>
                          <p className="text-xs text-neutral-600">
                            Contact: {req.contactPerson} ({req.contactNumber}) • Required:{" "}
                            {req.requiredDateTime}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleVerifyPending(req._id)}
                        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                      >
                        Verify &amp; Notify Donors
                      </button>
                    </div>
                  ))}
              </div>
            </section>
          ) : null}

          {/* Recent Blood Requests */}
          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#FEE2E2] pb-4">
              <h2 className="text-lg font-extrabold text-neutral-900">
                Recent Blood Requests
              </h2>
              <Link
                href="/dashboard/hospital/requests"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626] hover:underline"
              >
                <span>Manage All Requests</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            {data.requests.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-500">
                No blood requests created yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.requests.slice(0, 5).map((req) => (
                  <div
                    key={req._id}
                    className="flex flex-col gap-2 rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <BloodGroupBadge bloodGroup={req.bloodGroup} />
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {req.unitsRequired} unit(s) • {req.component}
                        </p>
                        <p className="text-xs text-neutral-600">
                          Radius: {req.searchRadiusKm} km • Donor Responses:{" "}
                          {req.responses.length}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <UrgencyBadge urgency={req.urgency} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </HospitalPortalShell>
  );
}
