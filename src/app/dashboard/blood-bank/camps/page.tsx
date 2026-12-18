"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Calendar, ImagePlus, LocateFixed, PlusCircle } from "lucide-react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { LeafletMap } from "@/components/maps/LeafletMap";

export default function BloodBankCampsPage() {
  const { sessionToken } = useAuth();
  const { toast } = useToast();

  const data = useQuery(
    api.bloodBank.getBloodBankDashboard,
    sessionToken ? { sessionToken } : "skip"
  );
  const createCamp = useMutation(api.bloodBank.createDonationCamp);
  const updateStatus = useMutation(api.bloodBank.updateDonationCampStatus);
  const generateUpload = useMutation(api.auth.generateDocumentUploadUrl);

  const [form, setForm] = useState({
    campName: "",
    organizerName: "",
    campDate: "",
    startTime: "09:00",
    endTime: "16:00",
    venue: "",
    city: "Bengaluru",
    latitude: 12.9716,
    longitude: 77.5946,
    contactNumber: "",
    description: "",
  });
  const [bannerStorageId, setBannerStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [bannerName, setBannerName] = useState<string>("");
  const [publishing, setPublishing] = useState(false);

  const handleBannerUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !data) return;
    try {
      const url = await generateUpload({
        purpose: "camp_banner",
        identifier: data.bloodBank.officialEmail,
      });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type || "image/png" },
        body: file,
      });
      const json = (await res.json()) as { storageId: Id<"_storage"> };
      setBannerStorageId(json.storageId);
      setBannerName(file.name);
      toast({ title: "Camp banner uploaded", variant: "success" });
    } catch {
      toast({ title: "Banner upload failed", variant: "error" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setPublishing(true);
    try {
      await createCamp({
        sessionToken,
        ...form,
        bannerStorageId,
      });
      setForm({
        campName: "",
        organizerName: "",
        campDate: "",
        startTime: "09:00",
        endTime: "16:00",
        venue: "",
        city: data?.bloodBank.city ?? "Bengaluru",
        latitude: data?.bloodBank.latitude ?? 12.9716,
        longitude: data?.bloodBank.longitude ?? 77.5946,
        contactNumber: data?.bloodBank.phone ?? "",
        description: "",
      });
      setBannerStorageId(undefined);
      setBannerName("");
      toast({
        title: "Donation camp published",
        description:
          "Visible now on Landing, Donor, and Hospital dashboards.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Publish failed",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setPublishing(false);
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
              <PlusCircle className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
              <span>Publish Blood Donation Camp</span>
            </h1>
            <p className="mt-1 text-xs text-neutral-600">
              Published camps appear immediately in Donor and Hospital portals and notify consenting donors in the city.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="c-name" className="mb-1 block text-xs font-semibold">
                Camp Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={form.campName}
                onChange={(e) => setForm({ ...form, campName: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-org" className="mb-1 block text-xs font-semibold">
                Organizer Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-org"
                type="text"
                required
                value={form.organizerName}
                onChange={(e) =>
                  setForm({ ...form, organizerName: e.target.value })
                }
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-date" className="mb-1 block text-xs font-semibold">
                Camp Date <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-date"
                type="date"
                required
                value={form.campDate}
                onChange={(e) => setForm({ ...form, campDate: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-start" className="mb-1 block text-xs font-semibold">
                Start Time <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-start"
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-end" className="mb-1 block text-xs font-semibold">
                End Time <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-end"
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-phone" className="mb-1 block text-xs font-semibold">
                Contact Number <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-phone"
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
              <label htmlFor="c-venue" className="mb-1 block text-xs font-semibold">
                Venue <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-venue"
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-city" className="mb-1 block text-xs font-semibold">
                City <span aria-hidden="true">*</span>
              </label>
              <input
                id="c-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] px-3 text-sm"
              />
            </div>
            <div className="flex items-end">
              <label className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3 text-xs font-semibold text-[#B91C1C]">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">
                  {bannerName ? bannerName : "Upload Banner Image"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="visually-hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="c-desc" className="mb-1 block text-xs font-semibold">
              Description <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="c-desc"
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-800">
                Camp GPS Location ({form.latitude}, {form.longitude})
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
              zoom={12}
              interactivePicker
              onPickLocation={(lat, lng) =>
                setForm((p) => ({ ...p, latitude: lat, longitude: lng }))
              }
              markers={[
                {
                  id: "camp",
                  lat: form.latitude,
                  lng: form.longitude,
                  title: form.campName || "Camp Venue",
                  kind: "camp",
                },
              ]}
              heightClassName="h-[220px]"
            />
          </div>

          <button
            type="submit"
            disabled={publishing}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-6 py-2.5 text-sm font-bold text-white"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>{publishing ? "Publishing..." : "Publish Camp"}</span>
          </button>
        </form>

        {/* Published Camps */}
        {data ? (
          <section className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-neutral-900 mb-4">
              Your Published Donation Camps ({data.camps.length})
            </h2>
            <div className="space-y-3">
              {data.camps.map((c) => (
                <div
                  key={c._id}
                  className="flex flex-col gap-3 rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-neutral-900">
                      {c.campName}{" "}
                      <span className="ml-2 rounded-full bg-white border border-[#FECACA] px-2 py-0.5 text-[11px] capitalize text-[#B91C1C]">
                        {c.status}
                      </span>
                    </p>
                    <p className="text-xs text-neutral-600">
                      {c.campDate} ({c.startTime}–{c.endTime}) • {c.venue}, {c.city}
                    </p>
                  </div>
                  {c.status === "upcoming" && sessionToken ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateStatus({
                            sessionToken,
                            campId: c._id,
                            status: "completed",
                          })
                        }
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                      >
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateStatus({
                            sessionToken,
                            campId: c._id,
                            status: "cancelled",
                          })
                        }
                        className="rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </BloodBankPortalShell>
  );
}
