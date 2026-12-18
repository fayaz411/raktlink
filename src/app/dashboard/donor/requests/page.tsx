"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  CheckCircle2,
  Navigation,
  PlusCircle,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  RequestStatusBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";
import {
  BLOOD_COMPONENTS,
  BLOOD_GROUPS,
  SEARCH_RADII,
  googleMapsDirectionsUrl,
} from "@/lib/utils";

export default function DonorRequestsPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.donor.getDonorDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const verifiedHospitals = useQuery(api.public.getVerifiedHospitalsDirectory);

  const submitRequest = useMutation(api.donor.submitUserBloodRequest);
  const respondReq = useMutation(api.donor.respondToBloodRequest);

  const [form, setForm] = useState({
    hospitalId: "",
    bloodGroup: "O+",
    component: "Whole Blood",
    unitsRequired: 1,
    urgency: "Urgent" as "Normal" | "Urgent" | "Critical",
    requiredDateTime: "",
    contactPerson: "",
    contactNumber: "",
    additionalInfo: "",
    searchRadiusKm: 25,
  });
  const [submitting, setSubmitting] = useState(false);

  const selectedHospital = verifiedHospitals?.find(
    (h) => h._id === form.hospitalId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    if (!form.hospitalId) {
      toast({
        title: "Select a verified hospital",
        description: "All user blood requests require verification by a licensed hospital.",
        variant: "error",
      });
      return;
    }
    setSubmitting(true);
    try {
      await submitRequest({
        sessionToken,
        hospitalId: form.hospitalId as never,
        bloodGroup: form.bloodGroup as never,
        component: form.component as never,
        unitsRequired: Number(form.unitsRequired),
        urgency: form.urgency,
        requiredDateTime: form.requiredDateTime,
        contactPerson: form.contactPerson,
        contactNumber: form.contactNumber,
        additionalInfo: form.additionalInfo || undefined,
        searchRadiusKm: form.searchRadiusKm,
      });
      setForm({
        hospitalId: "",
        bloodGroup: "O+",
        component: "Whole Blood",
        unitsRequired: 1,
        urgency: "Urgent",
        requiredDateTime: "",
        contactPerson: "",
        contactNumber: "",
        additionalInfo: "",
        searchRadiusKm: 25,
      });
      toast({
        title: "Request submitted for hospital verification",
        description:
          "Once verified by the hospital, matching opted-in donors nearby will be notified.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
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
            ? "Emergency request accepted"
            : "Emergency request declined",
        variant: decision === "accepted" ? "success" : "info",
      });
    } catch (err) {
      toast({
        title: "Failed to respond",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  return (
    <DonorPortalShell>
      <div className="space-y-6">
        {/* Submit Emergency Blood Request */}
        <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
          <div className="border-b border-[#FEE2E2] pb-4">
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-neutral-900">
              <PlusCircle className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <span>Submit Emergency Blood Request</span>
            </h1>
            <p className="mt-1 text-xs text-neutral-600">
              Submit a blood requirement to a verified hospital. Once verified by hospital staff, matching opted-in donors within your chosen radius are notified automatically.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="req-hosp" className="mb-1 block text-xs font-semibold">
                  Verified Hospital <span aria-hidden="true">*</span>
                </label>
                <select
                  id="req-hosp"
                  required
                  value={form.hospitalId}
                  onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
                >
                  <option value="">Select hospital...</option>
                  {(verifiedHospitals ?? []).map((h) => (
                    <option key={h._id} value={h._id}>
                      {h.hospitalName} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="req-bg" className="mb-1 block text-xs font-semibold">
                  Required Blood Group <span aria-hidden="true">*</span>
                </label>
                <select
                  id="req-bg"
                  value={form.bloodGroup}
                  onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="req-comp" className="mb-1 block text-xs font-semibold">
                  Blood Component <span aria-hidden="true">*</span>
                </label>
                <select
                  id="req-comp"
                  value={form.component}
                  onChange={(e) => setForm({ ...form, component: e.target.value })}
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
                >
                  {BLOOD_COMPONENTS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="req-units" className="mb-1 block text-xs font-semibold">
                  Units Required <span aria-hidden="true">*</span>
                </label>
                <input
                  id="req-units"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={form.unitsRequired}
                  onChange={(e) =>
                    setForm({ ...form, unitsRequired: Number(e.target.value) })
                  }
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="req-urgency" className="mb-1 block text-xs font-semibold">
                  Urgency Level <span aria-hidden="true">*</span>
                </label>
                <select
                  id="req-urgency"
                  value={form.urgency}
                  onChange={(e) =>
                    setForm({
                      ...form,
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
                <label htmlFor="req-dt" className="mb-1 block text-xs font-semibold">
                  Required Date &amp; Time <span aria-hidden="true">*</span>
                </label>
                <input
                  id="req-dt"
                  type="datetime-local"
                  required
                  value={form.requiredDateTime}
                  onChange={(e) =>
                    setForm({ ...form, requiredDateTime: e.target.value })
                  }
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="req-person" className="mb-1 block text-xs font-semibold">
                  Contact Person <span aria-hidden="true">*</span>
                </label>
                <input
                  id="req-person"
                  type="text"
                  required
                  value={form.contactPerson}
                  onChange={(e) =>
                    setForm({ ...form, contactPerson: e.target.value })
                  }
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="req-phone" className="mb-1 block text-xs font-semibold">
                  Contact Number <span aria-hidden="true">*</span>
                </label>
                <input
                  id="req-phone"
                  type="tel"
                  required
                  value={form.contactNumber}
                  onChange={(e) =>
                    setForm({ ...form, contactNumber: e.target.value })
                  }
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="req-radius" className="mb-1 block text-xs font-semibold">
                  Donor Search Radius
                </label>
                <select
                  id="req-radius"
                  value={form.searchRadiusKm}
                  onChange={(e) =>
                    setForm({ ...form, searchRadiusKm: Number(e.target.value) })
                  }
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
                >
                  {SEARCH_RADII.map((r) => (
                    <option key={r} value={r}>
                      {r} km
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedHospital ? (
              <p className="rounded-xl bg-[#FFF5F5] px-3.5 py-2 text-xs text-neutral-700 border border-[#FEE2E2]">
                <strong>Hospital Location:</strong> {selectedHospital.address},{" "}
                {selectedHospital.city}
              </p>
            ) : null}

            <div>
              <label htmlFor="req-info" className="mb-1 block text-xs font-semibold">
                Additional Clinical / Desk Instructions
              </label>
              <textarea
                id="req-info"
                rows={2}
                value={form.additionalInfo}
                onChange={(e) =>
                  setForm({ ...form, additionalInfo: e.target.value })
                }
                placeholder="Ward/department reference or blood bank desk note (do not include sensitive patient personal details)."
                className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#DC2626] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit for Hospital Verification"}
            </button>
          </form>
        </section>

        {/* My Submitted Blood Requests */}
        <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-neutral-900">
            My Submitted Blood Requests
          </h2>
          {!data ? (
            <Skeleton className="mt-4 h-24 w-full" />
          ) : data.myRequests.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">
              You have not submitted any blood requests.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.myRequests.map((req) => (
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
                        {req.hospitalName} • Required: {req.requiredDateTime}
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

        {/* Incoming Donor Emergency Requests */}
        <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-neutral-900">
            Incoming Donor Emergency Alerts
          </h2>
          {!data ? (
            <Skeleton className="mt-4 h-24 w-full" />
          ) : data.incomingAlerts.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">
              No active emergency alerts for your blood group right now.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {data.incomingAlerts.map((alert) => (
                <div
                  key={alert._id}
                  className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/50 p-4 space-y-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                        <span className="text-sm font-bold text-neutral-900">
                          {alert.bloodGroup} • {alert.component} ({alert.unitsRequired} unit(s))
                        </span>
                        <UrgencyBadge urgency={alert.urgency} />
                        <RequestStatusBadge status={alert.status} />
                      </div>
                      <p className="mt-1 text-xs text-neutral-600">
                        {alert.hospitalName} ({alert.hospitalCity})
                        {alert.distanceKm !== null ? ` • ~${alert.distanceKm} km` : ""}
                      </p>
                    </div>
                    {!alert.response || alert.response.status === "pending" ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRespond(alert._id, "accepted")}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespond(alert._id, "declined")}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-4 py-2 text-xs font-semibold text-neutral-700"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                      </div>
                    ) : (
                      <span className="rounded-full bg-white border border-[#FECACA] px-3 py-1 text-xs font-bold capitalize text-[#B91C1C]">
                        {alert.response.status}
                      </span>
                    )}
                  </div>

                  {alert.verifiedCentreDetails ? (
                    <div className="rounded-xl border border-emerald-200 bg-white p-3.5 text-xs space-y-1.5">
                      <p className="flex items-center gap-1.5 font-bold text-emerald-800">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Verified Centre &amp; Directions</span>
                      </p>
                      <p>{alert.verifiedCentreDetails.hospitalAddress}</p>
                      <p>
                        Contact: {alert.verifiedCentreDetails.contactPerson} (
                        {alert.verifiedCentreDetails.contactNumber})
                      </p>
                      <p className="text-neutral-600">
                        {alert.verifiedCentreDetails.donationInstructions}
                      </p>
                      <a
                        href={googleMapsDirectionsUrl(
                          alert.verifiedCentreDetails.hospitalLatitude,
                          alert.verifiedCentreDetails.hospitalLongitude
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 font-bold text-white"
                      >
                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Directions</span>
                      </a>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DonorPortalShell>
  );
}
