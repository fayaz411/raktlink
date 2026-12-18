"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";

export default function HospitalManageRequestsPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.hospital.getHospitalDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  const verifyUserReq = useMutation(api.hospital.verifyUserSubmittedRequest);
  const updateReq = useMutation(api.hospital.updateBloodRequest);
  const scheduleDonation = useMutation(api.hospital.scheduleDonorDonation);
  const confirmDonation = useMutation(api.hospital.confirmCompletedDonation);

  const [editingReq, setEditingReq] = useState<{
    id: string;
    unitsRequired: number;
    urgency: "Normal" | "Urgent" | "Critical";
    requiredDateTime: string;
    additionalInfo: string;
  } | null>(null);

  const [confirmingResponse, setConfirmingResponse] = useState<{
    responseId: string;
    donorName: string;
    bloodGroup: string;
  } | null>(null);
  const [donationDate, setDonationDate] = useState("2026-12-18");
  const [unitsDonated, setUnitsDonated] = useState(1);
  const [markFulfilled, setMarkFulfilled] = useState(true);

  const handleStatusChange = async (
    requestId: string,
    status: "Fulfilled" | "Cancelled" | "Expired"
  ) => {
    if (!sessionToken) return;
    try {
      await updateReq({
        sessionToken,
        requestId: requestId as never,
        status,
      });
      toast({
        title: `Request marked ${status}`,
        description: "Notifications for this request have automatically stopped.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !editingReq) return;
    try {
      await updateReq({
        sessionToken,
        requestId: editingReq.id as never,
        unitsRequired: editingReq.unitsRequired,
        urgency: editingReq.urgency,
        requiredDateTime: editingReq.requiredDateTime,
        additionalInfo: editingReq.additionalInfo,
      });
      setEditingReq(null);
      toast({ title: "Request updated", variant: "success" });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  const handleConfirmDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !confirmingResponse) return;
    try {
      await confirmDonation({
        sessionToken,
        responseId: confirmingResponse.responseId as never,
        unitsDonated: Number(unitsDonated),
        donationDate,
        markRequestFulfilled: markFulfilled,
      });
      setConfirmingResponse(null);
      toast({
        title: "Verified donation confirmed",
        description: "Donor history and request status updated in real time.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Confirmation failed",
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
            Manage Blood Requests
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Track real-time request states, verify user submissions, schedule consenting donors, and confirm completed donations.
          </p>
        </div>

        {!data ? (
          <Skeleton className="h-64 w-full rounded-2xl" />
        ) : data.requests.length === 0 ? (
          <div className="rounded-2xl border border-[#FECACA] bg-white p-10 text-center text-sm text-neutral-500">
            No blood requests found.
          </div>
        ) : (
          <div className="space-y-4">
            {data.requests.map((req) => (
              <article
                key={req._id}
                className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <BloodGroupBadge bloodGroup={req.bloodGroup} size="lg" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-neutral-900">
                          {req.unitsRequired} unit(s) • {req.component}
                        </h2>
                        <UrgencyBadge urgency={req.urgency} />
                        <RequestStatusBadge status={req.status} />
                      </div>
                      <p className="mt-1 text-xs text-neutral-600">
                        Required: {req.requiredDateTime} • Radius: {req.searchRadiusKm} km •
                        Submitted by: <span className="capitalize">{req.submittedByRole}</span>
                      </p>
                      {req.additionalInfo ? (
                        <p className="mt-1 text-xs text-neutral-500">
                          Notes: {req.additionalInfo}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {req.status === "Pending" ? (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!sessionToken) return;
                          try {
                            const r = await verifyUserReq({
                              sessionToken,
                              requestId: req._id,
                            });
                            toast({
                              title: "Verified & broadcast",
                              description: `Notified ${r.notifiedDonorsCount} donor(s).`,
                              variant: "success",
                            });
                          } catch (err) {
                            toast({
                              title: "Error",
                              description: err instanceof Error ? err.message : "Failed",
                              variant: "error",
                            });
                          }
                        }}
                        className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Verify &amp; Notify</span>
                      </button>
                    ) : null}

                    {!["Fulfilled", "Cancelled", "Expired"].includes(req.status) ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingReq({
                              id: req._id,
                              unitsRequired: req.unitsRequired,
                              urgency: req.urgency,
                              requiredDateTime: req.requiredDateTime,
                              additionalInfo: req.additionalInfo ?? "",
                            })
                          }
                          className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-[#FFF5F5]"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(req._id, "Fulfilled")}
                          className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mark Fulfilled</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(req._id, "Cancelled")}
                          className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#B91C1C]"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Donor Responses */}
                <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                    Donor Responses ({req.responses.length})
                  </h3>
                  {req.responses.length === 0 ? (
                    <p className="mt-2 text-xs text-neutral-500">
                      No donor responses yet.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {req.responses.map((resp) => (
                        <div
                          key={resp._id}
                          className="flex flex-col gap-2 rounded-xl border border-[#FECACA] bg-white p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="font-bold text-neutral-900">
                              {resp.donorName} ({resp.bloodGroup}) •{" "}
                              <span className="capitalize text-[#B91C1C]">
                                {resp.status}
                              </span>
                            </p>
                            <p className="text-neutral-600">
                              Approx distance: ~{resp.distanceKm} km
                              {resp.donorPhone ? ` • Phone: ${resp.donorPhone}` : " • Contact hidden (no sharing consent)"}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {resp.donorPhone ? (
                              <a
                                href={`tel:${resp.donorPhone}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FFF5F5] px-2.5 py-1.5 font-semibold text-[#B91C1C]"
                              >
                                <Phone className="h-3 w-3" aria-hidden="true" />
                                <span>Call Donor</span>
                              </a>
                            ) : null}
                            {resp.status === "accepted" && sessionToken ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await scheduleDonation({
                                    sessionToken,
                                    responseId: resp._id,
                                    scheduledAt: req.requiredDateTime,
                                  });
                                  toast({
                                    title: "Donation screening scheduled",
                                    variant: "success",
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 font-semibold text-sky-800"
                              >
                                <CalendarClock className="h-3 w-3" aria-hidden="true" />
                                <span>Schedule</span>
                              </button>
                            ) : null}
                            {["accepted", "scheduled"].includes(resp.status) ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmingResponse({
                                    responseId: resp._id,
                                    donorName: resp.donorName,
                                    bloodGroup: resp.bloodGroup,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626] px-3 py-1.5 font-bold text-white"
                              >
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                <span>Confirm Completed Donation</span>
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Edit Request Dialog */}
      <ModalDialog
        open={Boolean(editingReq)}
        onClose={() => setEditingReq(null)}
        title="Edit Blood Request"
      >
        {editingReq ? (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label htmlFor="ed-units" className="mb-1 block text-xs font-semibold">
                Units Required
              </label>
              <input
                id="ed-units"
                type="number"
                min={1}
                max={50}
                value={editingReq.unitsRequired}
                onChange={(e) =>
                  setEditingReq({
                    ...editingReq,
                    unitsRequired: Number(e.target.value),
                  })
                }
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ed-urg" className="mb-1 block text-xs font-semibold">
                Urgency
              </label>
              <select
                id="ed-urg"
                value={editingReq.urgency}
                onChange={(e) =>
                  setEditingReq({
                    ...editingReq,
                    urgency: e.target.value as "Normal" | "Urgent" | "Critical",
                  })
                }
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
              >
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="ed-dt" className="mb-1 block text-xs font-semibold">
                Required Date &amp; Time
              </label>
              <input
                id="ed-dt"
                type="text"
                value={editingReq.requiredDateTime}
                onChange={(e) =>
                  setEditingReq({
                    ...editingReq,
                    requiredDateTime: e.target.value,
                  })
                }
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ed-notes" className="mb-1 block text-xs font-semibold">
                Instructions
              </label>
              <textarea
                id="ed-notes"
                rows={2}
                value={editingReq.additionalInfo}
                onChange={(e) =>
                  setEditingReq({
                    ...editingReq,
                    additionalInfo: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingReq(null)}
                className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : null}
      </ModalDialog>

      {/* Confirm Completed Donation Dialog */}
      <ModalDialog
        open={Boolean(confirmingResponse)}
        onClose={() => setConfirmingResponse(null)}
        title="Confirm Completed Donation"
        description={
          confirmingResponse
            ? `Record medically verified donation by ${confirmingResponse.donorName} (${confirmingResponse.bloodGroup}).`
            : undefined
        }
      >
        <form onSubmit={handleConfirmDonation} className="space-y-4">
          <div>
            <label htmlFor="cd-date" className="mb-1 block text-xs font-semibold">
              Donation Date
            </label>
            <input
              id="cd-date"
              type="date"
              required
              value={donationDate}
              onChange={(e) => setDonationDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cd-units" className="mb-1 block text-xs font-semibold">
              Units Collected
            </label>
            <input
              id="cd-units"
              type="number"
              min={1}
              max={4}
              value={unitsDonated}
              onChange={(e) => setUnitsDonated(Number(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <label className="flex items-center gap-2.5 text-xs font-medium text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={markFulfilled}
              onChange={(e) => setMarkFulfilled(e.target.checked)}
              className="h-4 w-4 accent-[#DC2626]"
            />
            <span>Mark blood request as Fulfilled and stop further notifications</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmingResponse(null)}
              className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
            >
              Confirm Verified Donation
            </button>
          </div>
        </form>
      </ModalDialog>
    </HospitalPortalShell>
  );
}
