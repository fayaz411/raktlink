"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  History,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { CardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";
import { googleMapsDirectionsUrl } from "@/lib/utils";

export default function DonorDashboardPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.donor.getDonorDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const toggleAvail = useMutation(api.donor.toggleDonorAvailability);
  const respondReq = useMutation(api.donor.respondToBloodRequest);

  const handleToggle = async () => {
    if (!sessionToken || !data) return;
    const next = !data.profile.isAvailable;
    try {
      await toggleAvail({ sessionToken, isAvailable: next });
      toast({
        title: next ? "Marked Available to Donate" : "Marked Currently Unavailable",
        description: next
          ? "You will receive matching emergency blood notifications."
          : "Emergency donor alerts are paused while you are unavailable.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Cannot update availability",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  const handleRespond = async (
    requestId: string,
    decision: "accepted" | "declined"
  ) => {
    if (!sessionToken) return;
    try {
      await respondReq({
        sessionToken,
        requestId: requestId as never,
        decision,
      });
      toast({
        title:
          decision === "accepted"
            ? "Request Accepted"
            : "Request Declined",
        description:
          decision === "accepted"
            ? "Verified hospital address, directions, and screening instructions are now unlocked."
            : "The hospital has been notified.",
        variant: decision === "accepted" ? "success" : "info",
      });
    } catch (err) {
      toast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  return (
    <DonorPortalShell>
      {!data ? (
        <div className="space-y-5">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid gap-4 md:grid-cols-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Welcome & Availability Card */}
          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <BloodGroupBadge bloodGroup={data.profile.bloodGroup} size="lg" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                    Welcome back
                  </p>
                  <h1 className="text-2xl font-extrabold text-neutral-900">
                    {data.user.name}
                  </h1>
                  <p className="mt-1 text-xs text-neutral-600">
                    {data.user.city} • Last Donation:{" "}
                    <strong>
                      {data.profile.lastDonationDate || "Not recorded"}
                    </strong>{" "}
                    • Verified Donations:{" "}
                    <strong>{data.totalVerifiedDonations}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggle}
                  aria-pressed={data.profile.isAvailable}
                  className={`inline-flex min-h-12 items-center gap-2.5 rounded-2xl border px-5 py-2.5 text-sm font-bold transition-all ${
                    data.profile.isAvailable
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-[#FECACA] bg-[#FFF5F5] text-neutral-700 hover:bg-[#FEE2E2]"
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      data.profile.isAvailable ? "bg-emerald-600" : "bg-neutral-400"
                    }`}
                  />
                  <span>
                    {data.profile.isAvailable
                      ? "Available to Donate"
                      : "Currently Unavailable"}
                  </span>
                </button>

                <Link
                  href="/dashboard/donor/requests"
                  className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C]"
                >
                  <span>Request Blood</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Incoming Emergency Requests */}
          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#FEE2E2] pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-neutral-900">
                  Matching Emergency Blood Alerts
                </h2>
                <p className="text-xs text-neutral-600">
                  Verified hospital requests matching your blood group ({data.profile.bloodGroup}) within radius.
                </p>
              </div>
              <span className="rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-bold text-[#B91C1C]">
                {data.incomingAlerts.length} Alert(s)
              </span>
            </div>

            {data.incomingAlerts.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-500">
                No active emergency alerts matching {data.profile.bloodGroup} near you right now.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {data.incomingAlerts.map((alert) => (
                  <div
                    key={alert._id}
                    className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/50 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                          <span className="text-sm font-extrabold text-neutral-900">
                            Urgent Blood Requirement: {alert.bloodGroup} ({alert.component})
                          </span>
                          <UrgencyBadge urgency={alert.urgency} />
                          <RequestStatusBadge status={alert.status} />
                        </div>
                        <p className="text-xs text-neutral-700">
                          <strong>{alert.hospitalName}</strong> ({alert.hospitalCity})
                          {alert.distanceKm !== null ? ` • ~${alert.distanceKm} km away` : ""}
                          {" • "}Units needed: {alert.unitsRequired} • Required by:{" "}
                          {alert.requiredDateTime}
                        </p>
                      </div>

                      {!alert.response || alert.response.status === "pending" ? (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRespond(alert._id, "accepted")}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Accept Request</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespond(alert._id, "declined")}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Decline</span>
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-white border border-[#FECACA] px-3 py-1 text-xs font-bold capitalize text-[#B91C1C]">
                          Your Response: {alert.response.status}
                        </span>
                      )}
                    </div>

                    {/* Verified Centre Details unlocked ONLY after Accept */}
                    {alert.verifiedCentreDetails ? (
                      <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4 text-xs space-y-2">
                        <p className="flex items-center gap-1.5 font-bold text-emerald-800">
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          <span>Verified Donation Centre &amp; Instructions</span>
                        </p>
                        <p className="text-neutral-700">
                          <strong>Address:</strong> {alert.verifiedCentreDetails.hospitalAddress}
                        </p>
                        <p className="text-neutral-700">
                          <strong>Hospital Contact:</strong>{" "}
                          {alert.verifiedCentreDetails.contactPerson} (
                          <a
                            href={`tel:${alert.verifiedCentreDetails.contactNumber}`}
                            className="font-semibold text-[#DC2626] underline"
                          >
                            {alert.verifiedCentreDetails.contactNumber}
                          </a>
                          )
                        </p>
                        <p className="text-neutral-600">
                          <strong>Instructions:</strong>{" "}
                          {alert.verifiedCentreDetails.donationInstructions}
                        </p>
                        <div className="pt-1">
                          <a
                            href={googleMapsDirectionsUrl(
                              alert.verifiedCentreDetails.hospitalLatitude,
                              alert.verifiedCentreDetails.hospitalLongitude
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 font-bold text-white hover:bg-[#B91C1C]"
                          >
                            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Get Navigation Directions</span>
                          </a>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3-Column Summary: Nearby Blood Banks, My Requests, Upcoming Camps & History */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Nearby Blood Banks */}
            <section className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-neutral-900">
                  <Building2 className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span>Nearby Blood Banks</span>
                </h2>
                <Link
                  href="/dashboard/donor/blood-banks"
                  className="text-xs font-bold text-[#DC2626] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {data.nearbyBloodBanks.slice(0, 3).map((b) => (
                  <div
                    key={b._id}
                    className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/50 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-neutral-900">{b.bloodBankName}</p>
                      {b.distanceKm !== null ? (
                        <span className="shrink-0 font-semibold text-[#B91C1C]">
                          {b.distanceKm} km
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-neutral-600 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#DC2626]" aria-hidden="true" />
                      {b.city} • {b.totalUnits} total units
                    </p>
                    <p className="mt-1 text-neutral-600 flex items-center gap-1">
                      <Phone className="h-3 w-3 text-[#DC2626]" aria-hidden="true" />
                      {b.phone}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Donation History Snapshot */}
            <section className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-neutral-900">
                  <History className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span>Recent Donations</span>
                </h2>
                <Link
                  href="/dashboard/donor/history"
                  className="text-xs font-bold text-[#DC2626] hover:underline"
                >
                  Full history
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {data.donations.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    No verified donations recorded yet.
                  </p>
                ) : (
                  data.donations.slice(0, 3).map((d) => (
                    <div
                      key={d._id}
                      className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-neutral-900">
                          {d.facilityName}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold capitalize text-emerald-700">
                          {d.status}
                        </span>
                      </div>
                      <p className="mt-1 text-neutral-600">
                        {d.donationDate} • {d.bloodGroup} ({d.component})
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Upcoming Camps */}
            <section className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-neutral-900">
                  <Calendar className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span>Upcoming Camps</span>
                </h2>
                <Link
                  href="/dashboard/donor/camps"
                  className="text-xs font-bold text-[#DC2626] hover:underline"
                >
                  Explore
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {data.upcomingCamps.slice(0, 3).map((c) => (
                  <div
                    key={c._id}
                    className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/50 p-3 text-xs"
                  >
                    <p className="font-bold text-neutral-900">{c.campName}</p>
                    <p className="mt-1 text-neutral-600">
                      {c.campDate} ({c.startTime}–{c.endTime})
                    </p>
                    <p className="mt-0.5 text-neutral-500">
                      {c.venue}, {c.city}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </DonorPortalShell>
  );
}
