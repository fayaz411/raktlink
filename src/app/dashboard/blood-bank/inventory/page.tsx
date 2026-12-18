"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { RefreshCw } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { CardSkeleton } from "@/components/ui/Skeleton";
import {
  BloodGroupBadge,
  InventoryStatusBadge,
} from "@/components/shared/StatusBadges";
import {
  BLOOD_COMPONENTS,
  BLOOD_GROUPS,
  formatRelativeTime,
} from "@/lib/utils";

export default function BloodBankInventoryPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.bloodBank.getBloodBankDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const upsertStock = useMutation(api.bloodBank.upsertInventoryStock);

  const [selectedComponent, setSelectedComponent] = useState<string>("All");
  const [modalState, setModalState] = useState<{
    bloodGroup: string;
    component: string;
  } | null>(null);
  const [operation, setOperation] = useState<
    "add" | "set" | "reserve" | "remove_expired" | "issue"
  >("add");
  const [units, setUnits] = useState(1);
  const [expiryDate, setExpiryDate] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !modalState) return;
    setSaving(true);
    try {
      await upsertStock({
        sessionToken,
        bloodGroup: modalState.bloodGroup as never,
        component: modalState.component as never,
        operation,
        units: Number(units),
        expiryDate: expiryDate || undefined,
      });
      setModalState(null);
      toast({
        title: "Inventory updated",
        description: `${modalState.bloodGroup} ${modalState.component} synchronized across all portals.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Inventory update failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BloodBankPortalShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900">
              Blood Inventory Management
            </h1>
            <p className="mt-1 text-xs text-neutral-600">
              All updates automatically synchronize to User and Hospital dashboards in real time. Negative values are blocked.
            </p>
          </div>
          <div>
            <label htmlFor="inv-comp-filter" className="visually-hidden">
              Filter by blood component
            </label>
            <select
              id="inv-comp-filter"
              value={selectedComponent}
              onChange={(e) => setSelectedComponent(e.target.value)}
              className="min-h-11 rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm font-medium"
            >
              <option value="All">All Blood Components</option>
              {BLOOD_COMPONENTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <CardSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BLOOD_GROUPS.map((bg) => {
              const groupRows = data.inventory.filter(
                (i) =>
                  i.bloodGroup === bg &&
                  (selectedComponent === "All" ||
                    i.component === selectedComponent)
              );
              const totalAvail = groupRows.reduce(
                (s, r) => s + r.availableUnits,
                0
              );
              const totalRes = groupRows.reduce(
                (s, r) => s + r.reservedUnits,
                0
              );
              const latestUpdate = groupRows.reduce(
                (max, r) => Math.max(max, r.updatedAt),
                0
              );
              const earliestExpiry = groupRows
                .map((r) => r.expiryDate)
                .sort()[0];
              const status =
                totalAvail <= 0
                  ? "out_of_stock"
                  : totalAvail <= 5
                    ? "low_stock"
                    : "available";

              return (
                <article
                  key={bg}
                  className="flex flex-col justify-between rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <BloodGroupBadge bloodGroup={bg} size="lg" />
                      <InventoryStatusBadge status={status} />
                    </div>

                    <p className="mt-3 text-xs font-semibold text-neutral-500">
                      {selectedComponent === "All"
                        ? "All Components Combined"
                        : selectedComponent}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#FFF5F5] p-3 text-xs">
                      <div>
                        <p className="text-neutral-500">Available</p>
                        <p className="text-lg font-extrabold text-neutral-900">
                          {totalAvail}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-500">Reserved</p>
                        <p className="text-lg font-extrabold text-[#B91C1C]">
                          {totalRes}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 text-[11px] text-neutral-600">
                      <p>
                        <strong>Nearest Expiry:</strong>{" "}
                        {earliestExpiry || "Not set"}
                      </p>
                      <p>
                        <strong>Last Updated:</strong>{" "}
                        {latestUpdate
                          ? formatRelativeTime(latestUpdate)
                          : "No stock logged"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setModalState({
                        bloodGroup: bg,
                        component:
                          selectedComponent === "All"
                            ? "Whole Blood"
                            : selectedComponent,
                      })
                    }
                    className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Update Stock</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ModalDialog
        open={Boolean(modalState)}
        onClose={() => setModalState(null)}
        title={`Update Stock — ${modalState?.bloodGroup ?? ""}`}
      >
        {modalState ? (
          <form onSubmit={handleSaveStock} className="space-y-4">
            <div>
              <label htmlFor="m-comp" className="mb-1 block text-xs font-semibold">
                Blood Component
              </label>
              <select
                id="m-comp"
                value={modalState.component}
                onChange={(e) =>
                  setModalState({ ...modalState, component: e.target.value })
                }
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
              <label htmlFor="m-op" className="mb-1 block text-xs font-semibold">
                Action
              </label>
              <select
                id="m-op"
                value={operation}
                onChange={(e) => setOperation(e.target.value as typeof operation)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
              >
                <option value="add">Add Blood Units</option>
                <option value="set">Set Exact Available Units</option>
                <option value="reserve">Reserve Units</option>
                <option value="issue">Record Issued Units</option>
                <option value="remove_expired">Remove Expired Units</option>
              </select>
            </div>
            <div>
              <label htmlFor="m-units" className="mb-1 block text-xs font-semibold">
                Units
              </label>
              <input
                id="m-units"
                type="number"
                min={0}
                required
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="m-exp" className="mb-1 block text-xs font-semibold">
                Expiry Date (optional)
              </label>
              <input
                id="m-exp"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalState(null)}
                className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white"
              >
                {saving ? "Updating..." : "Apply Update"}
              </button>
            </div>
          </form>
        ) : null}
      </ModalDialog>
    </BloodBankPortalShell>
  );
}
