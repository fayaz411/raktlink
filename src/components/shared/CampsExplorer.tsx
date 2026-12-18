"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import {
  Calendar,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Share2,
  Search,
  LocateFixed,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { googleMapsDirectionsUrl } from "@/lib/utils";
import { LeafletMap, type MapMarkerItem } from "@/components/maps/LeafletMap";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";

export function CampsExplorer() {
  const { toast } = useToast();
  const [city, setCity] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );

  const camps = useQuery(api.public.getPublicDonationCamps, {
    city: city.trim() || undefined,
    userLat: coords?.lat,
    userLng: coords?.lng,
  });

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast({
          title: "Location updated",
          description: "Showing distances to upcoming blood donation camps.",
          variant: "success",
        });
      },
      () => {
        toast({
          title: "Location permission declined",
          description: "Filter camps manually by city.",
          variant: "info",
        });
      }
    );
  };

  const markers: MapMarkerItem[] = useMemo(() => {
    return (camps ?? []).map((c) => ({
      id: c._id,
      lat: c.latitude,
      lng: c.longitude,
      title: c.campName,
      subtitle: `${c.campDate} • ${c.venue}, ${c.city}`,
      badge: "Donation Camp",
      kind: "camp",
    }));
  }, [camps]);

  const handleShare = async (camp: NonNullable<typeof camps>[number]) => {
    const shareText = `${camp.campName} organized by ${camp.organizerName} on ${camp.campDate} (${camp.startTime}–${camp.endTime}) at ${camp.venue}, ${camp.city}. Contact: ${camp.contactNumber}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: camp.campName,
          text: shareText,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareText);
    toast({
      title: "Camp details copied",
      description: "Camp schedule and venue details copied to clipboard.",
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
              Upcoming Blood Donation Camps
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Verified voluntary blood donation drives organized by licensed blood banks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Filter camps by city"
                placeholder="Filter by city..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="min-h-11 rounded-xl border border-[#FECACA] bg-white pl-9 pr-3 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={detectLocation}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-4 py-2 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
            >
              <LocateFixed className="h-4 w-4" aria-hidden="true" />
              <span>Near Me</span>
            </button>
          </div>
        </div>
      </div>

      <LeafletMap
        center={
          coords
            ? [coords.lat, coords.lng]
            : camps && camps.length > 0
              ? [camps[0].latitude, camps[0].longitude]
              : [12.9716, 77.5946]
        }
        zoom={11}
        markers={markers}
        heightClassName="h-[280px]"
      />

      {!camps ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : camps.length === 0 ? (
        <div className="rounded-2xl border border-[#FECACA] bg-white p-10 text-center shadow-sm">
          <Calendar
            className="mx-auto h-10 w-10 text-[#DC2626]/50"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-bold text-neutral-900">
            No upcoming blood donation camps published on RaktLink right now
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-neutral-500">
            Verified Bangalore blood banks publish camps directly from their portal. You can also check the official eRaktKosh Karnataka camp schedule for active drives today.
          </p>
          <a
            href="https://eraktkosh.mohfw.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
          >
            <span>View eRaktKosh Live Camp Schedule</span>
          </a>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {camps.map((camp) => (
            <article
              key={camp._id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#FECACA] bg-white shadow-sm"
            >
              {camp.bannerUrl ? (
                <div className="aspect-video w-full overflow-hidden border-b border-[#FEE2E2] bg-[#FFF5F5]">
                  <img
                    src={camp.bannerUrl}
                    alt={`${camp.campName} banner`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}

              <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#B91C1C]">
                    {camp.city}
                  </span>
                  {camp.distanceKm !== null ? (
                    <span className="text-xs font-semibold text-neutral-600">
                      {camp.distanceKm} km away
                    </span>
                  ) : null}
                </div>

                <h2 className="mt-2.5 text-base font-bold text-neutral-900">
                  {camp.campName}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-neutral-500">
                  Organized by {camp.organizerName}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-neutral-600">
                  {camp.description}
                </p>

                <div className="mt-4 space-y-1.5 text-xs text-neutral-700">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                    <span className="font-semibold">{camp.campDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                    <span>
                      {camp.startTime} – {camp.endTime}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                    <span>{camp.venue}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                    <span>{camp.contactNumber}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[#FEE2E2] p-4">
                <a
                  href={googleMapsDirectionsUrl(camp.latitude, camp.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Get Directions</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleShare(camp)}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FFF5F5]"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share Camp</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
