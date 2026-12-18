"use client";

import React from "react";
import { useQuery } from "convex/react";
import { Award, History, ShieldCheck } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { BloodGroupBadge } from "@/components/shared/StatusBadges";

export default function DonorHistoryPage() {
  const { sessionToken } = useAuth();
  const data = useQuery(
    api.donor.getDonorDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  return (
    <DonorPortalShell>
      {!data ? (
        <Skeleton className="h-56 w-full rounded-2xl" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <Award className="h-6 w-6 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-3xl font-extrabold text-neutral-900">
                {data.totalVerifiedDonations}
              </p>
              <p className="text-xs font-medium text-neutral-600">
                Total Verified Completed Donations
              </p>
            </div>
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <History className="h-6 w-6 text-[#DC2626]" aria-hidden="true" />
              <p className="mt-2 text-xl font-extrabold text-neutral-900">
                {data.profile.lastDonationDate || "None yet"}
              </p>
              <p className="text-xs font-medium text-neutral-600">
                Last Verified Donation Date
              </p>
            </div>
            <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
              <ShieldCheck className="h-6 w-6 text-emerald-600" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-neutral-900">
                Hospital-Verified Records Only
              </p>
              <p className="mt-0.5 text-xs text-neutral-600">
                Only medically confirmed donations count toward your statistics.
              </p>
            </div>
          </div>

          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <h1 className="text-xl font-extrabold text-neutral-900">
              Blood Donation History
            </h1>
            {data.donations.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">
                No completed donations have been recorded yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-[#FEE2E2]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FFF5F5] text-xs font-bold text-neutral-700">
                    <tr>
                      <th scope="col" className="px-4 py-3">Donation Date</th>
                      <th scope="col" className="px-4 py-3">Hospital / Blood Bank</th>
                      <th scope="col" className="px-4 py-3">Blood Group</th>
                      <th scope="col" className="px-4 py-3">Component</th>
                      <th scope="col" className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FEE2E2] text-xs">
                    {data.donations.map((d) => (
                      <tr key={d._id}>
                        <td className="px-4 py-3 font-semibold text-neutral-900">
                          {d.donationDate}
                        </td>
                        <td className="px-4 py-3 text-neutral-700">
                          {d.facilityName}
                        </td>
                        <td className="px-4 py-3">
                          <BloodGroupBadge bloodGroup={d.bloodGroup} size="sm" />
                        </td>
                        <td className="px-4 py-3 text-neutral-700">
                          {d.component} ({d.units}u)
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold capitalize text-emerald-700">
                            {d.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DonorPortalShell>
  );
}
