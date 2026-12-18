"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { AlertCircle, PlusCircle } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { BLOOD_COMPONENTS, BLOOD_GROUPS, SEARCH_RADII } from "@/lib/utils";

export default function HospitalCreateRequestPage() {
  const router = useRouter();
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.hospital.getHospitalDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const createReq = useMutation(api.hospital.createBloodRequest);

  const [form, setForm] = useState({
    bloodGroup: "O+",
    component: "Packed Red Blood Cells",
    unitsRequired: 2,
    urgency: "Critical" as "Normal" | "Urgent" | "Critical",
    requiredDateTime: "",
    contactPerson: "",
    contactNumber: "",
    additionalInfo: "",
    searchRadiusKm: 25,
  });
  const [submitting, setSubmitting] = useState(false);

  const isVerified = data?.hospital.verificationStatus === "verified";
  const effectiveContactPerson =
    form.contactPerson || data?.hospital.representativeName || "";
  const effectiveContactNumber =
    form.contactNumber || data?.hospital.phone || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSubmitting(true);
    try {
      const res = await createReq({
        sessionToken,
        bloodGroup: form.bloodGroup as never,
        component: form.component as never,
        unitsRequired: Number(form.unitsRequired),
        urgency: form.urgency,
        requiredDateTime: form.requiredDateTime,
        contactPerson: effectiveContactPerson,
        contactNumber: effectiveContactNumber,
        additionalInfo: form.additionalInfo || undefined,
        searchRadiusKm: Number(form.searchRadiusKm),
      });
      toast({
        title: "Emergency Blood Request Broadcast",
        description: `Notified ${res.notifiedDonorsCount} matching donor(s) and found ${res.matchingBloodBanksCount} blood bank(s) with stock.`,
        variant: "success",
      });
      router.push("/dashboard/hospital/requests");
    } catch (err) {
      toast({
        title: "Unable to create request",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <HospitalPortalShell>
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:p-8">
        <div className="border-b border-[#FEE2E2] pb-4">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-neutral-900">
            <PlusCircle className="h-6 w-6 text-[#DC2626]" aria-hidden="true" />
            <span>Create Emergency Blood Request</span>
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Verified hospital requests automatically scan nearby blood banks and alert matching, opted-in donors within your selected radius.
          </p>
        </div>

        {data && !isVerified ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-bold">Verification Required</p>
              <p className="mt-0.5">
                Only administrator-verified hospitals can broadcast emergency blood requests.
              </p>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="h-req-bg" className="mb-1 block text-xs font-semibold">
                Required Blood Group <span aria-hidden="true">*</span>
              </label>
              <select
                id="h-req-bg"
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="h-req-comp" className="mb-1 block text-xs font-semibold">
                Blood Component <span aria-hidden="true">*</span>
              </label>
              <select
                id="h-req-comp"
                value={form.component}
                onChange={(e) => setForm({ ...form, component: e.target.value })}
                className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
              >
                {BLOOD_COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="h-req-units" className="mb-1 block text-xs font-semibold">
                Number of Units <span aria-hidden="true">*</span>
              </label>
              <input
                id="h-req-units"
                type="number"
                min={1}
                max={50}
                required
                value={form.unitsRequired}
                onChange={(e) =>
                  setForm({ ...form, unitsRequired: Number(e.target.value) })
                }
                className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="h-req-urg" className="mb-1 block text-xs font-semibold">
                Urgency Level <span aria-hidden="true">*</span>
              </label>
              <select
                id="h-req-urg"
                value={form.urgency}
                onChange={(e) =>
                  setForm({
                    ...form,
                    urgency: e.target.value as "Normal" | "Urgent" | "Critical",
                  })
                }
                className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
              >
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="h-req-dt" className="mb-1 block text-xs font-semibold">
                Required Date &amp; Time <span aria-hidden="true">*</span>
              </label>
              <input
                id="h-req-dt"
                type="datetime-local"
                required
                value={form.requiredDateTime}
                onChange={(e) =>
                  setForm({ ...form, requiredDateTime: e.target.value })
                }
                className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="h-req-radius" className="mb-1 block text-xs font-semibold">
                Donor Search Radius <span aria-hidden="true">*</span>
              </label>
              <select
                id="h-req-radius"
                value={form.searchRadiusKm}
                onChange={(e) =>
                  setForm({ ...form, searchRadiusKm: Number(e.target.value) })
                }
                className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
              >
                {SEARCH_RADII.map((r) => (
                  <option key={r} value={r}>
                    {r} km radius
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="h-req-person" className="mb-1 block text-xs font-semibold">
                Contact Person <span aria-hidden="true">*</span>
              </label>
              <input
                id="h-req-person"
                type="text"
                required
                value={effectiveContactPerson}
                onChange={(e) =>
                  setForm({ ...form, contactPerson: e.target.value })
                }
                className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="h-req-phone" className="mb-1 block text-xs font-semibold">
                Contact Phone <span aria-hidden="true">*</span>
              </label>
              <input
                id="h-req-phone"
                type="tel"
                required
                value={effectiveContactNumber}
                onChange={(e) =>
                  setForm({ ...form, contactNumber: e.target.value })
                }
                className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
              />
            </div>
          </div>

          {data?.hospital ? (
            <div className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5] p-3.5 text-xs text-neutral-700">
              <strong>Hospital Location:</strong> {data.hospital.hospitalName},{" "}
              {data.hospital.address}, {data.hospital.city} (
              {data.hospital.latitude}, {data.hospital.longitude})
            </div>
          ) : null}

          <div>
            <label htmlFor="h-req-notes" className="mb-1 block text-xs font-semibold">
              Additional Instructions for Donors
            </label>
            <textarea
              id="h-req-notes"
              rows={3}
              value={form.additionalInfo}
              onChange={(e) =>
                setForm({ ...form, additionalInfo: e.target.value })
              }
              placeholder="e.g. Report to Emergency Blood Bank Desk, Gate 2, with valid government photo ID."
              className="w-full rounded-xl border border-[#FECACA] p-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isVerified}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#DC2626] px-6 py-3 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-50"
          >
            {submitting
              ? "Broadcasting Emergency Request..."
              : "Create & Notify Matching Donors"}
          </button>
        </form>
      </div>
    </HospitalPortalShell>
  );
}
