"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { LocateFixed, Save, ShieldCheck } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { BloodGroupBadge } from "@/components/shared/StatusBadges";

type DonorDashboardData = NonNullable<
  ReturnType<typeof useQuery<typeof api.donor.getDonorDashboard>>
>;

function DonorProfileFormInner({
  data,
  mode,
  sessionToken,
}: {
  data: DonorDashboardData;
  mode: "profile" | "settings";
  sessionToken: string | null;
}) {
  const { toast } = useToast();
  const updateProfile = useMutation(api.donor.updateDonorProfileAndConsents);

  const cMap = new Map(data.consents.map((c) => [c.consentType, c.granted]));
  const [form, setForm] = useState({
    name: data.user.name,
    phone: data.user.phone,
    city: data.user.city,
    address: data.user.address,
    lastDonationDate: data.profile.lastDonationDate ?? "",
    willingToDonate: data.profile.willingToDonate,
    latitude: data.profile.latitude,
    longitude: data.profile.longitude,
    consentDonationRequests: cMap.get("donation_requests") ?? false,
    consentContactSharing: cMap.get("contact_sharing") ?? false,
    consentLocationAccess: cMap.get("location_access") ?? false,
  });
  const [saving, setSaving] = useState(false);

  const handleDetectGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((p) => ({
          ...p,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          consentLocationAccess: true,
        }));
        toast({
          title: "Location refreshed",
          description: "Click Save Changes to persist your updated radius coordinates.",
          variant: "info",
        });
      },
      () => {
        toast({
          title: "Location access declined",
          variant: "info",
        });
      }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSaving(true);
    try {
      await updateProfile({
        sessionToken,
        name: form.name,
        phone: form.phone,
        city: form.city,
        address: form.address,
        lastDonationDate: form.lastDonationDate || undefined,
        willingToDonate: form.willingToDonate,
        latitude: form.latitude,
        longitude: form.longitude,
        consentDonationRequests: form.consentDonationRequests,
        consentContactSharing: form.consentContactSharing,
        consentLocationAccess: form.consentLocationAccess,
      });
      toast({
        title: "Profile & consents saved",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Unable to save",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#FEE2E2] pb-4">
        <div>
          <h1 className="text-xl font-extrabold text-neutral-900">
            {mode === "profile" ? "My Donor Profile" : "Privacy & Consent Settings"}
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Manage your contact information, availability, and explicit privacy consents.
          </p>
        </div>
        <BloodGroupBadge bloodGroup={data.profile.bloodGroup} size="lg" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="p-name" className="mb-1 block text-xs font-semibold">
            Full Name
          </label>
          <input
            id="p-name"
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-phone" className="mb-1 block text-xs font-semibold">
            Phone Number
          </label>
          <input
            id="p-phone"
            type="tel"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-city" className="mb-1 block text-xs font-semibold">
            City
          </label>
          <input
            id="p-city"
            type="text"
            required
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="p-last" className="mb-1 block text-xs font-semibold">
            Last Blood Donation Date
          </label>
          <input
            id="p-last"
            type="date"
            value={form.lastDonationDate}
            onChange={(e) =>
              setForm({ ...form, lastDonationDate: e.target.value })
            }
            className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="p-addr" className="mb-1 block text-xs font-semibold">
          Address (Private — never shown publicly)
        </label>
        <textarea
          id="p-addr"
          rows={2}
          required
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
        />
      </div>

      <fieldset className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/60 p-4 space-y-3">
        <legend className="flex items-center gap-1.5 px-2 text-xs font-bold text-[#B91C1C]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Explicit Consent Controls</span>
        </legend>

        <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.willingToDonate}
            onChange={(e) =>
              setForm({ ...form, willingToDonate: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 accent-[#DC2626]"
          />
          <span>I am willing to participate as a voluntary blood donor.</span>
        </label>

        <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.consentDonationRequests}
            onChange={(e) =>
              setForm({ ...form, consentDonationRequests: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 accent-[#DC2626]"
          />
          <span>Consent to receive matching emergency blood donation requests.</span>
        </label>

        <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.consentContactSharing}
            onChange={(e) =>
              setForm({ ...form, consentContactSharing: e.target.checked })
            }
            className="mt-0.5 h-4 w-4 accent-[#DC2626]"
          />
          <span>Consent to share my phone number with verified hospitals.</span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.consentLocationAccess}
              onChange={(e) =>
                setForm({ ...form, consentLocationAccess: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 accent-[#DC2626]"
            />
            <span>Consent to location-based radius matching (approximate distance only).</span>
          </label>
          <button
            type="button"
            onClick={handleDetectGps}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C]"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Update GPS</span>
          </button>
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
      >
        <Save className="h-4 w-4" aria-hidden="true" />
        <span>{saving ? "Saving..." : "Save Changes"}</span>
      </button>
    </form>
  );
}

export function DonorProfileSettingsView({
  mode = "profile",
}: {
  mode?: "profile" | "settings";
}) {
  const { sessionToken } = useAuth();
  const data = useQuery(
    api.donor.getDonorDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  if (!data) {
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  return (
    <DonorProfileFormInner
      key={data.profile._id}
      data={data}
      mode={mode}
      sessionToken={sessionToken}
    />
  );
}

export default function DonorProfilePage() {
  return (
    <DonorPortalShell>
      <DonorProfileSettingsView mode="profile" />
    </DonorPortalShell>
  );
}
