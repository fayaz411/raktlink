"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { RefreshCw } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { BLOOD_COMPONENTS, BLOOD_GROUPS } from "@/lib/utils";
import { InventoryStatusBadge } from "@/components/shared/StatusBadges";

export default function BloodBankUpdateStockPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.bloodBank.getBloodBankDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const upsertStock = useMutation(api.bloodBank.upsertInventoryStock);

  const [bloodGroup, setBloodGroup] = useState("O+");
  const [component, setComponent] = useState("Whole Blood");
  const [operation, setOperation] = useState<
    "add" | "set" | "reserve" | "remove_expired" | "issue"
  >("add");
  const [units, setUnits] = useState(5);
  const [expiryDate, setExpiryDate] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSaving(true);
    try {
      const res = await upsertStock({
        sessionToken,
        bloodGroup: bloodGroup as never,
        component: component as never,
        operation,
        units: Number(units),
        expiryDate: expiryDate || undefined,
        lowStockThreshold: Number(lowStockThreshold),
      });
      toast({
        title: "Stock updated in real time",
        description: `${bloodGroup} ${component}: ${res.availableUnits} available, ${res.reservedUnits} reserved.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Update failed",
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
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-5"
        >
          <div className="border-b border-[#FEE2E2] pb-4">
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-neutral-900">
              <RefreshCw className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <span>Update Blood Stock</span>
            </h1>
            <p className="mt-1 text-xs text-neutral-600">
              Add units, reserve blood, record issued units, or remove expired stock safely.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="us-bg" className="mb-1 block text-xs font-semibold">
                Blood Group
              </label>
              <select
                id="us-bg"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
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
              <label htmlFor="us-comp" className="mb-1 block text-xs font-semibold">
                Blood Component
              </label>
              <select
                id="us-comp"
                value={component}
                onChange={(e) => setComponent(e.target.value)}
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
              <label htmlFor="us-op" className="mb-1 block text-xs font-semibold">
                Stock Operation
              </label>
              <select
                id="us-op"
                value={operation}
                onChange={(e) => setOperation(e.target.value as typeof operation)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm"
              >
                <option value="add">Add Blood Units</option>
                <option value="set">Set Available Units</option>
                <option value="reserve">Reserve Units</option>
                <option value="issue">Record Issued Units</option>
                <option value="remove_expired">Remove Expired Units</option>
              </select>
            </div>
            <div>
              <label htmlFor="us-units" className="mb-1 block text-xs font-semibold">
                Units
              </label>
              <input
                id="us-units"
                type="number"
                min={0}
                required
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="us-exp" className="mb-1 block text-xs font-semibold">
                Expiry Date
              </label>
              <input
                id="us-exp"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="us-thresh" className="mb-1 block text-xs font-semibold">
                Low-Stock Threshold
              </label>
              <input
                id="us-thresh"
                type="number"
                min={1}
                max={50}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "Saving..." : "Apply Inventory Update"}</span>
          </button>
        </form>

        {/* Full Live Inventory Ledger */}
        {data ? (
          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-neutral-900 mb-4">
              Live Component Ledger
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-[#FEE2E2]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF5F5] text-neutral-700 font-bold">
                  <tr>
                    <th scope="col" className="px-4 py-3">Group</th>
                    <th scope="col" className="px-4 py-3">Component</th>
                    <th scope="col" className="px-4 py-3">Available</th>
                    <th scope="col" className="px-4 py-3">Reserved</th>
                    <th scope="col" className="px-4 py-3">Issued</th>
                    <th scope="col" className="px-4 py-3">Expiry</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FEE2E2]">
                  {data.inventory.map((row) => (
                    <tr key={row._id}>
                      <td className="px-4 py-3 font-extrabold text-[#B91C1C]">
                        {row.bloodGroup}
                      </td>
                      <td className="px-4 py-3">{row.component}</td>
                      <td className="px-4 py-3 font-bold">{row.availableUnits}</td>
                      <td className="px-4 py-3">{row.reservedUnits}</td>
                      <td className="px-4 py-3">{row.issuedUnits}</td>
                      <td className="px-4 py-3">{row.expiryDate}</td>
                      <td className="px-4 py-3">
                        <InventoryStatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </BloodBankPortalShell>
  );
}
