"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { MapPin, Phone, Send, Shield, Users } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { BloodGroupBadge } from "@/components/shared/StatusBadges";
import { BLOOD_GROUPS, SEARCH_RADII } from "@/lib/utils";

export default function HospitalFindDonorsPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const [bloodGroup, setBloodGroup] = useState("");
  const [city, setCity] = useState("");
  const [maxDistanceKm, setMaxDistanceKm] = useState<number | undefined>(50);
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [lastDonationBefore, setLastDonationBefore] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState("");

  const donors = useQuery(
    api.hospital.findMatchingDonors,
    sessionToken
      ? {
          sessionToken,
          bloodGroup: (bloodGroup || undefined) as never,
          city: city.trim() || undefined,
          maxDistanceKm,
          onlyAvailable,
          lastDonationBefore: lastDonationBefore || undefined,
        }
      : "skip"
  );
  const hospDashboard = useQuery(
    api.hospital.getHospitalDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const sendDirect = useMutation(api.hospital.sendDirectDonorRequest);

  const activeRequests = (hospDashboard?.requests ?? []).filter((r) =>
    ["Active", "Donor Accepted", "Donation Scheduled"].includes(r.status)
  );

  const handleSendRequest = async (donorUserId: string) => {
    if (!sessionToken) return;
    const reqId = selectedRequestId || activeRequests[0]?._id;
    if (!reqId) {
      toast({
        title: "No active blood request selected",
        description: "Create an active blood request first to notify a donor.",
        variant: "error",
      });
      return;
    }
    try {
      await sendDirect({
        sessionToken,
        donorUserId: donorUserId as never,
        requestId: reqId as never,
      });
      toast({
        title: "Donation request sent",
        description: "The consenting donor has received a real-time alert.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not notify donor",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  return (
    <HospitalPortalShell>
      <div className="space-y-6">
        <div className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold text-neutral-900">
            Find Blood Donors
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Only consenting donors are listed. Precise residential addresses are hidden; phone numbers appear only when the donor has granted contact-sharing consent.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="fd-bg" className="mb-1 block text-xs font-semibold">
                Blood Group
              </label>
              <select
                id="fd-bg"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
              >
                <option value="">All Groups</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="fd-dist" className="mb-1 block text-xs font-semibold">
                Distance
              </label>
              <select
                id="fd-dist"
                value={maxDistanceKm ?? ""}
                onChange={(e) =>
                  setMaxDistanceKm(
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
              >
                <option value="">Any Distance</option>
                {SEARCH_RADII.map((r) => (
                  <option key={r} value={r}>
                    Within {r} km
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="fd-city" className="mb-1 block text-xs font-semibold">
                City
              </label>
              <input
                id="fd-city"
                type="search"
                placeholder="e.g. Bengaluru"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="fd-last" className="mb-1 block text-xs font-semibold">
                Last Donation Before
              </label>
              <input
                id="fd-last"
                type="date"
                value={lastDonationBefore}
                onChange={(e) => setLastDonationBefore(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>

            <div className="flex items-end">
              <label className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="h-4 w-4 accent-[#DC2626]"
                />
                <span>Available Only</span>
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#FEE2E2] pt-4">
            <label htmlFor="fd-req" className="text-xs font-bold text-neutral-700">
              Attach Alert to Active Request:
            </label>
            <select
              id="fd-req"
              value={selectedRequestId || activeRequests[0]?._id || ""}
              onChange={(e) => setSelectedRequestId(e.target.value)}
              className="min-h-10 rounded-xl border border-[#FECACA] bg-white px-3 text-xs"
            >
              {activeRequests.length === 0 ? (
                <option value="">No active requests available</option>
              ) : (
                activeRequests.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.bloodGroup} {r.component} ({r.unitsRequired}u • {r.urgency})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {!donors ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : donors.length === 0 ? (
          <div className="rounded-2xl border border-[#FECACA] bg-white p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-[#DC2626]/50" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-neutral-900">
              No consenting donors match these filters
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {donors.map((d) => (
              <article
                key={d._id}
                className="flex flex-col justify-between rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-neutral-900">
                        {d.donorName}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-600">
                        <MapPin className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                        {d.city}
                        {d.approximateDistanceKm !== null
                          ? ` • ~${d.approximateDistanceKm} km away`
                          : ""}
                      </p>
                    </div>
                    <BloodGroupBadge bloodGroup={d.bloodGroup} />
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-neutral-600">
                    <p>
                      <strong>Availability:</strong>{" "}
                      <span
                        className={
                          d.isAvailable
                            ? "font-bold text-emerald-700"
                            : "text-neutral-500"
                        }
                      >
                        {d.isAvailable ? "Available to Donate" : "Unavailable"}
                      </span>
                    </p>
                    <p>
                      <strong>Last Donation:</strong>{" "}
                      {d.lastDonationDate ?? "Not recorded"} •{" "}
                      {d.totalCompletedDonations} verified
                    </p>
                    {d.contactConsented && d.phone ? (
                      <p className="flex items-center gap-1.5 font-semibold text-neutral-900">
                        <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                        <a href={`tel:${d.phone}`} className="hover:underline">
                          {d.phone}
                        </a>
                      </p>
                    ) : (
                      <p className="flex items-center gap-1.5 text-neutral-500">
                        <Shield className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
                        <span>Phone withheld (consent required)</span>
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!d.isAvailable || activeRequests.length === 0}
                  onClick={() => handleSendRequest(d.donorUserId)}
                  className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send Donation Request</span>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </HospitalPortalShell>
  );
}
