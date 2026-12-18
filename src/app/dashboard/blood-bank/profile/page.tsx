"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Copy,
  FileUp,
  LocateFixed,
  Navigation,
  Phone,
  Save,
  Share2,
} from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { LeafletMap } from "@/components/maps/LeafletMap";
import { googleMapsDirectionsUrl } from "@/lib/utils";

type BloodBankDashboardData = NonNullable<
  ReturnType<typeof useQuery<typeof api.bloodBank.getBloodBankDashboard>>
>;

function BloodBankProfileFormInner({
  data,
  heading,
  sessionToken,
}: {
  data: BloodBankDashboardData;
  heading: string;
  sessionToken: string | null;
}) {
  const { toast } = useToast();
  const updateProfile = useMutation(api.bloodBank.updateBloodBankProfile);
  const generateUpload = useMutation(api.auth.generateDocumentUploadUrl);
  const attachDoc = useMutation(api.auth.uploadAdditionalVerificationDocument);

  const [form, setForm] = useState({
    bloodBankName: data.bloodBank.bloodBankName,
    representativeName: data.bloodBank.representativeName,
    phone: data.bloodBank.phone,
    operatingHours: data.bloodBank.operatingHours,
    address: data.bloodBank.address,
    city: data.bloodBank.city,
    latitude: data.bloodBank.latitude,
    longitude: data.bloodBank.longitude,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSaving(true);
    try {
      await updateProfile({ sessionToken, ...form });
      toast({ title: "Blood bank profile updated", variant: "success" });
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

  const handleCopyLocation = async () => {
    const text = `${form.bloodBankName} — ${form.address}, ${form.city} (${form.latitude}, ${form.longitude}) | Phone: ${form.phone} | Map: ${googleMapsDirectionsUrl(form.latitude, form.longitude)}`;
    await navigator.clipboard.writeText(text);
    toast({
      title: "Verified location copied",
      description: "Shareable blood bank coordinates & address copied.",
      variant: "success",
    });
  };

  const handleShareLocation = async () => {
    const text = `${form.bloodBankName} — ${form.address}, ${form.city}. Phone: ${form.phone}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: form.bloodBankName,
          text,
          url: googleMapsDirectionsUrl(form.latitude, form.longitude),
        });
        return;
      } catch {
        // Fallback
      }
    }
    await handleCopyLocation();
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionToken) return;
    try {
      const url = await generateUpload({
        purpose: "verification_document",
        identifier: data.bloodBank.officialEmail,
      });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      const json = (await res.json()) as { storageId: Id<"_storage"> };
      await attachDoc({
        sessionToken,
        documentType: "Blood Bank Licence",
        fileName: file.name,
        storageId: json.storageId,
      });
      toast({ title: "Document attached", variant: "success" });
    } catch {
      toast({ title: "Upload failed", variant: "error" });
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FEE2E2] pb-4">
          <div>
            <h1 className="text-xl font-extrabold text-neutral-900">{heading}</h1>
            <p className="text-xs text-neutral-600">
              Licence: <strong>{data.bloodBank.licenseNumber}</strong> • Status:{" "}
              <strong className="capitalize">{data.bloodBank.verificationStatus}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyLocation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3 py-2 text-xs font-bold text-[#B91C1C]"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Location</span>
            </button>
            <button
              type="button"
              onClick={handleShareLocation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3 py-2 text-xs font-bold text-[#B91C1C]"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Location</span>
            </button>
            <a
              href={googleMapsDirectionsUrl(form.latitude, form.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-2 text-xs font-bold text-white"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Get Directions</span>
            </a>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bbp-name" className="mb-1 block text-xs font-semibold">
              Blood Bank Name
            </label>
            <input
              id="bbp-name"
              type="text"
              required
              value={form.bloodBankName}
              onChange={(e) =>
                setForm({ ...form, bloodBankName: e.target.value })
              }
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="bbp-rep" className="mb-1 block text-xs font-semibold">
              Authorized Representative
            </label>
            <input
              id="bbp-rep"
              type="text"
              required
              value={form.representativeName}
              onChange={(e) =>
                setForm({ ...form, representativeName: e.target.value })
              }
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="bbp-phone" className="mb-1 block text-xs font-semibold">
              Contact Phone
            </label>
            <input
              id="bbp-phone"
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="bbp-hours" className="mb-1 block text-xs font-semibold">
              Operating Hours
            </label>
            <input
              id="bbp-hours"
              type="text"
              required
              value={form.operatingHours}
              onChange={(e) =>
                setForm({ ...form, operatingHours: e.target.value })
              }
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="bbp-city" className="mb-1 block text-xs font-semibold">
              City
            </label>
            <input
              id="bbp-city"
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div className="flex items-end">
            <a
              href={`tel:${form.phone}`}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-4 text-xs font-bold text-[#B91C1C]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Contact Blood Bank ({form.phone})</span>
            </a>
          </div>
        </div>

        <div>
          <label htmlFor="bbp-addr" className="mb-1 block text-xs font-semibold">
            Address
          </label>
          <textarea
            id="bbp-addr"
            rows={2}
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-800">
              Verified GPS Pin ({form.latitude}, {form.longitude})
            </span>
            <button
              type="button"
              onClick={() =>
                navigator.geolocation?.getCurrentPosition((pos) =>
                  setForm((p) => ({
                    ...p,
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                  }))
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] px-2.5 py-1 text-xs font-semibold text-[#B91C1C]"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Detect GPS</span>
            </button>
          </div>
          <LeafletMap
            center={[form.latitude, form.longitude]}
            zoom={13}
            interactivePicker
            onPickLocation={(lat, lng) =>
              setForm((p) => ({ ...p, latitude: lat, longitude: lng }))
            }
            markers={[
              {
                id: "bank",
                lat: form.latitude,
                lng: form.longitude,
                title: form.bloodBankName,
                kind: "blood_bank",
              },
            ]}
            heightClassName="h-[240px]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-bold text-white"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Profile"}</span>
        </button>
      </form>

      <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-neutral-900">
            Verification Documents ({data.documents.length})
          </h2>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3.5 py-2 text-xs font-semibold text-[#B91C1C]">
            <FileUp className="h-4 w-4" aria-hidden="true" />
            <span>Upload Document</span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleDocUpload}
              className="visually-hidden"
            />
          </label>
        </div>
        {data.documents.map((d) => (
          <div
            key={d._id}
            className="flex items-center justify-between rounded-xl border border-[#FEE2E2] px-3.5 py-2.5 text-xs"
          >
            <span>
              <strong>{d.fileName}</strong> ({d.status})
            </span>
            {d.url ? (
              <a
                href={d.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#DC2626] hover:underline"
              >
                View File
              </a>
            ) : null}
          </div>
        ))}
      </section>
    </div>
  );
}

export function BloodBankProfileView({
  heading = "Blood Bank Profile & Location Sharing",
}: {
  heading?: string;
}) {
  const { sessionToken } = useAuth();
  const data = useQuery(
    api.bloodBank.getBloodBankDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  if (!data) return <Skeleton className="h-72 w-full rounded-2xl" />;

  return (
    <BloodBankProfileFormInner
      key={data.bloodBank._id}
      data={data}
      heading={heading}
      sessionToken={sessionToken}
    />
  );
}

export default function BloodBankProfilePage() {
  return (
    <BloodBankPortalShell>
      <BloodBankProfileView />
    </BloodBankPortalShell>
  );
}
