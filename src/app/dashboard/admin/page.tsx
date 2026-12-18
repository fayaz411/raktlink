"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Activity,
  Building2,
  CheckCircle2,
  FileText,
  Flag,
  Hospital,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatRelativeTime } from "@/lib/utils";
import {
  RequestStatusBadge,
  UrgencyBadge,
} from "@/components/shared/StatusBadges";

type AdminTab =
  | "verifications"
  | "accounts"
  | "requests"
  | "camps"
  | "audit";

export default function AdminDashboardPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>("verifications");

  const data = useQuery(
    api.admin.getAdminDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  const reviewHospital = useMutation(api.admin.reviewHospitalVerification);
  const reviewBank = useMutation(api.admin.reviewBloodBankVerification);
  const toggleAccount = useMutation(api.admin.toggleAccountStatus);
  const moderateRequest = useMutation(api.admin.moderateBloodRequest);
  const removeCamp = useMutation(api.admin.removeFraudulentCamp);

  const navItems: DashboardNavItem[] = [
    {
      href: "/dashboard/admin",
      label: "Admin Governance",
      shortLabel: "Admin",
      icon: ShieldCheck,
    },
  ];

  const handleReviewHospital = async (
    hospitalId: string,
    decision: "verified" | "rejected"
  ) => {
    if (!sessionToken) return;
    try {
      await reviewHospital({
        sessionToken,
        hospitalId: hospitalId as never,
        decision,
        reason:
          decision === "rejected"
            ? "Licence verification details incomplete"
            : undefined,
      });
      toast({
        title: `Hospital ${decision}`,
        variant: decision === "verified" ? "success" : "info",
      });
    } catch (err) {
      toast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    }
  };

  const handleReviewBank = async (
    bloodBankId: string,
    decision: "verified" | "rejected"
  ) => {
    if (!sessionToken) return;
    try {
      await reviewBank({
        sessionToken,
        bloodBankId: bloodBankId as never,
        decision,
        reason:
          decision === "rejected"
            ? "Licence verification details incomplete"
            : undefined,
      });
      toast({
        title: `Blood Bank ${decision}`,
        variant: decision === "verified" ? "success" : "info",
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
    <DashboardShell
      portalTitle="Restricted Administrative Portal"
      roleLabel="Platform Governance Admin"
      navItems={navItems}
    >
      {!data ? (
        <Skeleton className="h-80 w-full rounded-2xl" />
      ) : (
        <div className="space-y-6">
          {/* Header & KPIs */}
          <div className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-extrabold text-neutral-900">
              Platform Governance &amp; Verification Console
            </h1>
            <p className="mt-1 text-xs text-neutral-600">
              Verify hospitals and blood banks, inspect uploaded licence documents, moderate suspicious requests, and audit platform activity.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                <Hospital className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                <p className="mt-2 text-2xl font-extrabold text-neutral-900">
                  {data.stats.pendingHospitals}
                </p>
                <p className="text-xs text-neutral-600">Pending Hospitals</p>
              </div>
              <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                <Building2 className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                <p className="mt-2 text-2xl font-extrabold text-neutral-900">
                  {data.stats.pendingBloodBanks}
                </p>
                <p className="text-xs text-neutral-600">Pending Blood Banks</p>
              </div>
              <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                <Users className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                <p className="mt-2 text-2xl font-extrabold text-neutral-900">
                  {data.stats.totalUsers}
                </p>
                <p className="text-xs text-neutral-600">Total Accounts</p>
              </div>
              <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                <ShieldAlert className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                <p className="mt-2 text-2xl font-extrabold text-[#DC2626]">
                  {data.stats.flaggedRequests}
                </p>
                <p className="text-xs text-neutral-600">Flagged Requests</p>
              </div>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["verifications", "Facility Verifications"],
                ["accounts", "Registered Accounts"],
                ["requests", "Blood Requests"],
                ["camps", "Donation Camps"],
                ["audit", "Audit Logs"],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`min-h-10 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                  activeTab === tabId
                    ? "bg-[#DC2626] text-white"
                    : "border border-[#FECACA] bg-white text-neutral-700 hover:bg-[#FFF5F5]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: Verifications */}
          {activeTab === "verifications" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-extrabold text-neutral-900">
                  Hospitals ({data.hospitals.length})
                </h2>
                {data.hospitals.map((h) => (
                  <div
                    key={h._id}
                    className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/40 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {h.hospitalName}
                        </p>
                        <p className="text-neutral-600">
                          Licence: {h.licenseNumber} • {h.city}
                        </p>
                        <p className="text-neutral-500">
                          Rep: {h.representativeName} ({h.officialEmail})
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${
                          h.verificationStatus === "verified"
                            ? "bg-emerald-50 text-emerald-700"
                            : h.verificationStatus === "rejected"
                              ? "bg-red-50 text-[#B91C1C]"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {h.verificationStatus}
                      </span>
                    </div>

                    {h.documents.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {h.documents.map((doc) => (
                          <a
                            key={doc._id}
                            href={doc.url ?? "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 font-semibold text-[#B91C1C]"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{doc.fileName}</span>
                          </a>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex gap-2 pt-1">
                      {h.verificationStatus !== "verified" ? (
                        <button
                          type="button"
                          onClick={() => handleReviewHospital(h._id, "verified")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Verify Hospital</span>
                        </button>
                      ) : null}
                      {h.verificationStatus !== "rejected" ? (
                        <button
                          type="button"
                          onClick={() => handleReviewHospital(h._id, "rejected")}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 font-semibold text-[#B91C1C]"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </section>

              <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-extrabold text-neutral-900">
                  Blood Banks ({data.bloodBanks.length})
                </h2>
                {data.bloodBanks.map((b) => (
                  <div
                    key={b._id}
                    className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/40 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {b.bloodBankName}
                        </p>
                        <p className="text-neutral-600">
                          Licence: {b.licenseNumber} • {b.city}
                        </p>
                        <p className="text-neutral-500">
                          Rep: {b.representativeName} ({b.officialEmail})
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${
                          b.verificationStatus === "verified"
                            ? "bg-emerald-50 text-emerald-700"
                            : b.verificationStatus === "rejected"
                              ? "bg-red-50 text-[#B91C1C]"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {b.verificationStatus}
                      </span>
                    </div>

                    {b.documents.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {b.documents.map((doc) => (
                          <a
                            key={doc._id}
                            href={doc.url ?? "#"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 font-semibold text-[#B91C1C]"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{doc.fileName}</span>
                          </a>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex gap-2 pt-1">
                      {b.verificationStatus !== "verified" ? (
                        <button
                          type="button"
                          onClick={() => handleReviewBank(b._id, "verified")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Verify Blood Bank</span>
                        </button>
                      ) : null}
                      {b.verificationStatus !== "rejected" ? (
                        <button
                          type="button"
                          onClick={() => handleReviewBank(b._id, "rejected")}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 font-semibold text-[#B91C1C]"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </section>
            </div>
          ) : null}

          {/* Tab 2: Accounts */}
          {activeTab === "accounts" ? (
            <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-extrabold text-neutral-900 mb-4">
                Registered Platform Accounts
              </h2>
              <div className="overflow-x-auto rounded-2xl border border-[#FEE2E2]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FFF5F5] text-neutral-700 font-bold">
                    <tr>
                      <th scope="col" className="px-4 py-3">Name</th>
                      <th scope="col" className="px-4 py-3">Email</th>
                      <th scope="col" className="px-4 py-3">Role</th>
                      <th scope="col" className="px-4 py-3">City</th>
                      <th scope="col" className="px-4 py-3">Status</th>
                      <th scope="col" className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FEE2E2]">
                    {data.users.map((u) => (
                      <tr key={u._id}>
                        <td className="px-4 py-3 font-bold">{u.name}</td>
                        <td className="px-4 py-3">{u.email}</td>
                        <td className="px-4 py-3 capitalize">{u.role.replace("_", " ")}</td>
                        <td className="px-4 py-3">{u.city}</td>
                        <td className="px-4 py-3 capitalize font-semibold">
                          {u.accountStatus}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {u.role !== "admin" && sessionToken ? (
                            <button
                              type="button"
                              onClick={() =>
                                toggleAccount({
                                  sessionToken,
                                  targetUserId: u._id,
                                  status:
                                    u.accountStatus === "active"
                                      ? "suspended"
                                      : "active",
                                })
                              }
                              className="rounded-lg border border-[#FECACA] bg-[#FFF5F5] px-2.5 py-1 font-semibold text-[#B91C1C]"
                            >
                              {u.accountStatus === "active"
                                ? "Suspend"
                                : "Activate"}
                            </button>
                          ) : (
                            <span className="text-neutral-400">Protected</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {/* Tab 3: Requests Moderation */}
          {activeTab === "requests" ? (
            <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-extrabold text-neutral-900">
                Blood Request Monitoring &amp; Moderation
              </h2>
              {data.requests.map((r) => (
                <div
                  key={r._id}
                  className="flex flex-col gap-3 rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/40 p-4 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#B91C1C]">
                        {r.bloodGroup}
                      </span>
                      <span className="font-bold text-neutral-900">
                        {r.hospitalName}
                      </span>
                      <UrgencyBadge urgency={r.urgency} />
                      <RequestStatusBadge status={r.status} />
                      {r.isFlagged ? (
                        <span className="rounded-full bg-[#DC2626] px-2 py-0.5 font-bold text-white">
                          Flagged
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-neutral-600">
                      {r.unitsRequired}u {r.component} • {r.contactPerson} ({r.contactNumber})
                    </p>
                  </div>
                  {sessionToken ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          moderateRequest({
                            sessionToken,
                            requestId: r._id,
                            action: r.isFlagged ? "clear_flag" : "flag",
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-white px-3 py-1.5 font-semibold text-[#B91C1C]"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{r.isFlagged ? "Clear Flag" : "Flag"}</span>
                      </button>
                      {r.status !== "Cancelled" ? (
                        <button
                          type="button"
                          onClick={() =>
                            moderateRequest({
                              sessionToken,
                              requestId: r._id,
                              action: "cancel",
                            })
                          }
                          className="rounded-xl bg-[#DC2626] px-3 py-1.5 font-bold text-white"
                        >
                          Remove Listing
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </section>
          ) : null}

          {/* Tab 4: Camps */}
          {activeTab === "camps" ? (
            <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-extrabold text-neutral-900">
                Donation Camp Listings
              </h2>
              {data.camps.map((c) => (
                <div
                  key={c._id}
                  className="flex flex-col gap-2 rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/40 p-4 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-neutral-900">
                      {c.campName} ({c.status})
                    </p>
                    <p className="text-neutral-600">
                      {c.campDate} • {c.venue}, {c.city}
                    </p>
                  </div>
                  {c.status !== "cancelled" && sessionToken ? (
                    <button
                      type="button"
                      onClick={() => removeCamp({ sessionToken, campId: c._id })}
                      className="rounded-xl border border-red-200 bg-white px-3 py-1.5 font-semibold text-[#B91C1C]"
                    >
                      Remove Listing
                    </button>
                  ) : null}
                </div>
              ))}
            </section>
          ) : null}

          {/* Tab 5: Audit Logs */}
          {activeTab === "audit" ? (
            <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-neutral-900 mb-4">
                <Activity className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                <span>Security &amp; Compliance Audit Logs</span>
              </h2>
              <div className="space-y-2 text-xs">
                {data.auditLogs.map((log) => (
                  <div
                    key={log._id}
                    className="flex flex-col gap-1 rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/40 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <span className="font-bold text-[#B91C1C]">
                        [{log.action}]
                      </span>{" "}
                      <span className="text-neutral-800">{log.summary}</span>
                    </div>
                    <span className="shrink-0 text-neutral-500">
                      {log.actorRole ?? "system"} •{" "}
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </DashboardShell>
  );
}
