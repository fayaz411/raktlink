"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Clock,
  Navigation,
  PackageCheck,
  Phone,
  Share2,
} from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { InventoryStatusBadge } from "@/components/shared/StatusBadges";
import { formatRelativeTime, googleMapsDirectionsUrl } from "@/lib/utils";

export default function HospitalBloodBankDirectoryPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.hospital.getHospitalDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const requestUnits = useMutation(api.hospital.requestBloodFromBank);

  const [reserveModal, setReserveModal] = useState<{
    bloodBankId: string;
    bloodBankName: string;
    inventoryId: string;
    bloodGroup: string;
    component: string;
    availableUnits: number;
  } | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [units, setUnits] = useState(1);
  const [notes, setNotes] = useState("");

  const activeRequests = (data?.requests ?? []).filter((r) =>
    ["Active", "Donor Accepted", "Donation Scheduled"].includes(r.status)
  );

  const handleShareLocation = async (
    bank: NonNullable<typeof data>["nearbyBloodBanks"][number]
  ) => {
    const directions = googleMapsDirectionsUrl(bank.latitude, bank.longitude);
    const text = `${bank.bloodBankName} | ${bank.address}, ${bank.city} | Phone: ${bank.phone} | Directions: ${directions}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: bank.bloodBankName, text });
        return;
      } catch {
        // Fallback
      }
    }
    await navigator.clipboard.writeText(text);
    toast({
      title: "Blood bank location copied",
      description: "Ready to share with patient or family members.",
      variant: "success",
    });
  };

  const handleReserveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !reserveModal) return;
    const reqId = selectedRequestId || activeRequests[0]?._id;
    if (!reqId) {
      toast({
        title: "Create an active blood request first",
        description: "Link blood bank reservations to an active hospital request.",
        variant: "error",
      });
      return;
    }
    try {
      await requestUnits({
        sessionToken,
        requestId: reqId as never,
        bloodBankId: reserveModal.bloodBankId as never,
        inventoryId: reserveModal.inventoryId as never,
        units: Number(units),
        notes: notes || undefined,
      });
      setReserveModal(null);
      setNotes("");
      toast({
        title: "Request sent to blood bank",
        description: "The blood bank will confirm reservation and issue status.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Request failed",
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
            Blood Bank Directory &amp; Live Stock
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Inspect verified regional blood bank inventory, share locations with families, or request component units.
          </p>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              Reminder: Always confirm real-time component availability, cross-matching samples, and collection requirements directly with the blood bank prior to dispatch.
            </span>
          </div>
        </div>

        {!data ? (
          <div className="grid gap-4 md:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="space-y-5">
            {data.nearbyBloodBanks.map((bank) => (
              <article
                key={bank._id}
                className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-neutral-900">
                        {bank.bloodBankName}
                      </h2>
                      <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#B91C1C]">
                        {bank.distanceKm} km away
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">
                      {bank.address}, {bank.city} • {bank.operatingHours}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-neutral-700">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                        {bank.phone}
                      </span>
                      <span className="inline-flex items-center gap-1 text-neutral-500">
                        <Clock className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                        Updated{" "}
                        {formatRelativeTime(
                          bank.lastInventoryUpdate ?? bank.updatedAt
                        )}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShareLocation(bank)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3.5 py-2 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share Blood Bank Location</span>
                    </button>
                    <a
                      href={googleMapsDirectionsUrl(bank.latitude, bank.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                    >
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Directions</span>
                    </a>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#FEE2E2]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFF5F5] text-neutral-700">
                      <tr>
                        <th scope="col" className="px-3.5 py-2.5 font-bold">Group</th>
                        <th scope="col" className="px-3.5 py-2.5 font-bold">Component</th>
                        <th scope="col" className="px-3.5 py-2.5 font-bold">Available</th>
                        <th scope="col" className="px-3.5 py-2.5 font-bold">Status</th>
                        <th scope="col" className="px-3.5 py-2.5 font-bold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FEE2E2]">
                      {bank.inventory.map((row) => (
                        <tr key={row._id}>
                          <td className="px-3.5 py-2.5 font-extrabold text-[#B91C1C]">
                            {row.bloodGroup}
                          </td>
                          <td className="px-3.5 py-2.5 text-neutral-800">
                            {row.component}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-neutral-900">
                            {row.availableUnits} units
                          </td>
                          <td className="px-3.5 py-2.5">
                            <InventoryStatusBadge status={row.status} />
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              disabled={row.availableUnits <= 0 || activeRequests.length === 0}
                              onClick={() =>
                                setReserveModal({
                                  bloodBankId: bank._id,
                                  bloodBankName: bank.bloodBankName,
                                  inventoryId: row._id,
                                  bloodGroup: row.bloodGroup,
                                  component: row.component,
                                  availableUnits: row.availableUnits,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-40"
                            >
                              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Request Units</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <ModalDialog
        open={Boolean(reserveModal)}
        onClose={() => setReserveModal(null)}
        title="Request Blood Units from Blood Bank"
        description={
          reserveModal
            ? `${reserveModal.bloodBankName} • ${reserveModal.bloodGroup} ${reserveModal.component} (${reserveModal.availableUnits} available)`
            : undefined
        }
      >
        {reserveModal ? (
          <form onSubmit={handleReserveSubmit} className="space-y-4">
            <div>
              <label htmlFor="rb-req" className="mb-1 block text-xs font-semibold">
                Link to Active Hospital Request
              </label>
              <select
                id="rb-req"
                value={selectedRequestId || activeRequests[0]?._id || ""}
                onChange={(e) => setSelectedRequestId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
              >
                {activeRequests.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.bloodGroup} {r.component} ({r.unitsRequired}u • {r.urgency})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rb-units" className="mb-1 block text-xs font-semibold">
                Units to Request
              </label>
              <input
                id="rb-units"
                type="number"
                min={1}
                max={reserveModal.availableUnits}
                required
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rb-notes" className="mb-1 block text-xs font-semibold">
                Notes for Blood Bank
              </label>
              <textarea
                id="rb-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReserveModal(null)}
                className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
              >
                Send Request
              </button>
            </div>
          </form>
        ) : null}
      </ModalDialog>
    </HospitalPortalShell>
  );
}
