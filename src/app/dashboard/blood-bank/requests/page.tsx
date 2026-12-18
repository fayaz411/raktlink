"use client";

import React from "react";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Lock, PackageCheck, Phone, XCircle } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";

export default function BloodBankHospitalRequestsPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.bloodBank.getBloodBankDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const manageReservation = useMutation(api.bloodBank.manageHospitalReservation);

  const handleAction = async (
    reservationId: string,
    action: "accept" | "decline" | "reserve" | "issue"
  ) => {
    if (!sessionToken) return;
    try {
      await manageReservation({
        sessionToken,
        reservationId: reservationId as never,
        action,
      });
      toast({
        title: `Request ${action}ed`,
        description: "Hospital notified and inventory synchronized.",
        variant: "success",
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
    <BloodBankPortalShell>
      <div className="space-y-6">
        <div className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold text-neutral-900">
            Hospital Blood Requests
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Accept, reserve, issue, or decline incoming component requests from verified hospitals.
          </p>
        </div>

        {!data ? (
          <Skeleton className="h-60 w-full rounded-2xl" />
        ) : data.incomingRequests.length === 0 ? (
          <div className="rounded-2xl border border-[#FECACA] bg-white p-10 text-center text-sm text-neutral-500">
            No hospital requests received yet.
          </div>
        ) : (
          <div className="space-y-4">
            {data.incomingRequests.map((req) => (
              <article
                key={req._id}
                className="flex flex-col gap-4 rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-start gap-3">
                  <BloodGroupBadge bloodGroup={req.bloodGroup} size="lg" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-neutral-900">
                        {req.hospitalName}
                      </h2>
                      <UrgencyBadge urgency={req.urgency as never} />
                      <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold capitalize text-[#B91C1C]">
                        {req.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-700">
                      <strong>
                        {req.units} unit(s) • {req.component}
                      </strong>{" "}
                      • Required: {req.requiredDateTime || "ASAP"}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-600">
                      <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                      <span>
                        {req.hospitalPhone} ({req.hospitalCity})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {req.status === "requested" ? (
                    <button
                      type="button"
                      onClick={() => handleAction(req._id, "accept")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3.5 py-2 text-xs font-bold text-[#B91C1C]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Accept Request</span>
                    </button>
                  ) : null}

                  {["requested", "accepted"].includes(req.status) ? (
                    <button
                      type="button"
                      onClick={() => handleAction(req._id, "reserve")}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900"
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reserve Units</span>
                    </button>
                  ) : null}

                  {["requested", "accepted", "reserved"].includes(req.status) ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAction(req._id, "issue")}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark as Issued</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(req._id, "decline")}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#B91C1C]"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                    </>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </BloodBankPortalShell>
  );
}
