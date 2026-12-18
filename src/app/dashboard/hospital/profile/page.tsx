"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { FileUp, LocateFixed, Save } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { LeafletMap } from "@/components/maps/LeafletMap";

type HospitalDashboardData = NonNullable<
  ReturnType<typeof useQuery<typeof api.hospital.getHospitalDashboard>>
>;

function HospitalProfileFormInner({
  data,
  heading,
  sessionToken,
}: {
  data: HospitalDashboardData;
  heading: string;
  sessionToken: string | null;
}) {
  const { toast } = useToast();
  const updateProfile = useMutation(api.hospital.updateHospitalProfile);
  const generateUpload = useMutation(api.auth.generateDocumentUploadUrl);
  const attachDoc = useMutation(api.auth.uploadAdditionalVerificationDocument);

  const [form, setForm] = useState({
    hospitalName: data.hospital.hospitalName,
    representativeName: data.hospital.representativeName,
    phone: data.hospital.phone,
    address: data.hospital.address,
    city: data.hospital.city,
    latitude: data.hospital.latitude,
    longitude: data.hospital.longitude,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSaving(true);
    try {
      await updateProfile({ sessionToken, ...form });
      toast({ title: "Hospital profile updated", variant: "success" });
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

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionToken) return;
    try {
      const url = await generateUpload({
        purpose: "verification_document",
        identifier: data.hospital.officialEmail,
      });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      const json = (await res.json()) as { storageId: Id<"_storage"> };
      await attachDoc({
        sessionToken,
        documentType: "Hospital Registration / Licence",
        fileName: file.name,
        storageId: json.storageId,
      });
      toast({ title: "Verification document uploaded", variant: "success" });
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
        <div className="border-b border-[#FEE2E2] pb-4">
          <h1 className="text-xl font-extrabold text-neutral-900">{heading}</h1>
          <p className="text-xs text-neutral-600">
            Licence Number: <strong>{data.hospital.licenseNumber}</strong> • Status:{" "}
            <strong className="capitalize">{data.hospital.verificationStatus}</strong>
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hp-name" className="mb-1 block text-xs font-semibold">
              Hospital Name
            </label>
            <input
              id="hp-name"
              type="text"
              required
              value={form.hospitalName}
              onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="hp-rep" className="mb-1 block text-xs font-semibold">
              Authorized Representative
            </label>
            <input
              id="hp-rep"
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
            <label htmlFor="hp-phone" className="mb-1 block text-xs font-semibold">
              Phone Number
            </label>
            <input
              id="hp-phone"
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="hp-city" className="mb-1 block text-xs font-semibold">
              City
            </label>
            <input
              id="hp-city"
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="hp-addr" className="mb-1 block text-xs font-semibold">
            Address
          </label>
          <textarea
            id="hp-addr"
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
              Hospital GPS Coordinates ({form.latitude}, {form.longitude})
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
              <span>Use GPS</span>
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
                id: "hosp",
                lat: form.latitude,
                lng: form.longitude,
                title: form.hospitalName,
                kind: "hospital",
              },
            ]}
            heightClassName="h-[220px]"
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
            <span>Upload Additional Document</span>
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

export function HospitalProfileView({
  heading = "Hospital Profile & Verification",
}: {
  heading?: string;
}) {
  const { sessionToken } = useAuth();
  const data = useQuery(
    api.hospital.getHospitalDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  if (!data) return <Skeleton className="h-72 w-full rounded-2xl" />;

  return (
    <HospitalProfileFormInner
      key={data.hospital._id}
      data={data}
      heading={heading}
      sessionToken={sessionToken}
    />
  );
}

export default function HospitalProfilePage() {
  return (
    <HospitalPortalShell>
      <HospitalProfileView />
    </HospitalPortalShell>
  );
}
