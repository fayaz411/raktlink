"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import {
  MapPin,
  Phone,
  Clock,
  Navigation,
  Search,
  LocateFixed,
  Building2,
  AlertCircle,
  Copy,
  ExternalLink,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import {
  BLOOD_COMPONENTS,
  BLOOD_GROUPS,
  SEARCH_RADII,
  formatRelativeTime,
  googleMapsDirectionsUrl,
} from "@/lib/utils";
import { LeafletMap, type MapMarkerItem } from "@/components/maps/LeafletMap";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { BloodGroupBadge, InventoryStatusBadge } from "./StatusBadges";

interface BloodBankExplorerProps {
  initialBloodGroup?: string;
  heading?: string;
  subtitle?: string;
}

export function BloodBankExplorer({
  initialBloodGroup = "",
  heading = "Find Blood & Verified Bangalore Blood Banks",
  subtitle = "Search licensed blood banks across Bengaluru, inspect live portal-reported inventory, and call facilities directly to confirm real-time stock.",
}: BloodBankExplorerProps) {
  const { toast } = useToast();
  const [bloodGroup, setBloodGroup] = useState<string>(initialBloodGroup);
  const [component, setComponent] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [radiusKm, setRadiusKm] = useState<number | undefined>(undefined);
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [selectedBankId, setSelectedBankId] = useState<string | null>(null);

  const banks = useQuery(api.public.searchPublicBloodBanks, {
    bloodGroup: (bloodGroup || undefined) as never,
    component: (component || undefined) as never,
    city: city.trim() || undefined,
    category: category || undefined,
    onlyAvailable,
    userLat: userCoords?.lat,
    userLng: userCoords?.lng,
    radiusKm: userCoords ? radiusKm : undefined,
  });

  const selectedBank = useMemo(
    () => banks?.find((b) => b._id === selectedBankId) ?? null,
    [banks, selectedBankId]
  );

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation unsupported",
        description: "Please filter by city or category instead.",
        variant: "error",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        if (!radiusKm) setRadiusKm(25);
        toast({
          title: "Location detected",
          description: "Showing verified blood banks sorted by distance.",
          variant: "success",
        });
      },
      () => {
        toast({
          title: "Location permission denied",
          description: "You can still filter blood banks manually by city or category.",
          variant: "info",
        });
      }
    );
  };

  const markers: MapMarkerItem[] = useMemo(() => {
    const list: MapMarkerItem[] = (banks ?? []).map((b) => ({
      id: b._id,
      lat: b.latitude,
      lng: b.longitude,
      title: b.bloodBankName,
      subtitle: b.hasLiveInventory
        ? `${b.city} • ${b.totalAvailableUnits} portal-reported units`
        : `${b.city} • ${b.category} (${b.phone})`,
      badge: b.category,
      kind: "blood_bank",
    }));
    if (userCoords) {
      list.push({
        id: "me",
        lat: userCoords.lat,
        lng: userCoords.lng,
        title: "Your Current Location",
        badge: "You",
        kind: "user",
      });
    }
    return list;
  }, [banks, userCoords]);

  const mapCenter: [number, number] = userCoords
    ? [userCoords.lat, userCoords.lng]
    : banks && banks.length > 0
      ? [banks[0].latitude, banks[0].longitude]
      : [12.9716, 77.5946];

  const handleCopyLocation = async (bank: NonNullable<typeof selectedBank>) => {
    const text = `${bank.bloodBankName} — ${bank.address}, ${bank.city} (${bank.latitude}, ${bank.longitude}) | Phone: ${bank.phone}`;
    await navigator.clipboard.writeText(text);
    toast({
      title: "Location copied",
      description: "Blood bank address and contact details copied to clipboard.",
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
              {heading}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={detectLocation}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-4 py-2 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            <span>
              {userCoords ? "Location Active" : "Use Current Location"}
            </span>
          </button>
        </div>

        <search className="mt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label
                htmlFor="filter-bg"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Blood Group
              </label>
              <select
                id="filter-bg"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm text-neutral-900"
              >
                <option value="">All Blood Groups</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-comp"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Blood Component
              </label>
              <select
                id="filter-comp"
                value={component}
                onChange={(e) => setComponent(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm text-neutral-900"
              >
                <option value="">All Components</option>
                {BLOOD_COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-cat"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Facility Type
              </label>
              <select
                id="filter-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm text-neutral-900"
              >
                <option value="">All Types</option>
                <option value="Government">Government</option>
                <option value="Charitable / Voluntary">Charitable / Voluntary</option>
                <option value="Hospital-Based">Hospital-Based</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-city"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                City
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="filter-city"
                  type="search"
                  placeholder="e.g. Bengaluru"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white pl-9 pr-3 text-sm text-neutral-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-radius"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Search Radius
              </label>
              <select
                id="filter-radius"
                value={radiusKm ?? ""}
                onChange={(e) =>
                  setRadiusKm(
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                disabled={!userCoords}
                className="min-h-11 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-sm text-neutral-900 disabled:bg-neutral-50 disabled:text-neutral-400"
              >
                <option value="">
                  {userCoords ? "Any Distance" : "Enable GPS first"}
                </option>
                {SEARCH_RADII.map((r) => (
                  <option key={r} value={r}>
                    Within {r} km
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5]/60 px-3 text-xs font-semibold text-neutral-800">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="h-4 w-4 accent-[#DC2626]"
                />
                <span>Live Portal Stock Only</span>
              </label>
            </div>
          </div>
        </search>

        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              RaktLink displays only genuine inventory updated by verified blood banks. For facilities not yet syncing live units into RaktLink, call the listed desk number or verify live stock on eRaktKosh before traveling.
            </span>
          </div>
          <a
            href="https://eraktkosh.mohfw.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-bold text-[#B91C1C] hover:underline"
          >
            <span>Open eRaktKosh</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Interactive Map */}
      <LeafletMap
        center={mapCenter}
        zoom={userCoords ? 12 : 11}
        markers={markers}
        radiusKm={userCoords ? radiusKm : undefined}
        radiusCenter={userCoords ? [userCoords.lat, userCoords.lng] : undefined}
        heightClassName="h-[320px]"
      />

      {/* Results Count */}
      {banks ? (
        <div className="flex items-center justify-between text-xs font-semibold text-neutral-600">
          <span>Showing {banks.length} verified blood bank(s)</span>
        </div>
      ) : null}

      {/* Results Grid */}
      {!banks ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : banks.length === 0 ? (
        <div className="rounded-2xl border border-[#FECACA] bg-white p-10 text-center shadow-sm">
          <Building2
            className="mx-auto h-10 w-10 text-[#DC2626]/50"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-bold text-neutral-900">
            No matching verified blood banks found
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-neutral-500">
            {onlyAvailable
              ? "Live portal stock is currently synced only by blood banks using the RaktLink Blood Bank Portal. Turn off \"Live Portal Stock Only\" to view all verified Bangalore blood banks near you."
              : "Try increasing your search radius or clearing the city/category filters."}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {onlyAvailable ? (
              <button
                type="button"
                onClick={() => setOnlyAvailable(false)}
                className="inline-flex min-h-10 items-center rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
              >
                Show All Verified Blood Banks
              </button>
            ) : null}
            {radiusKm ? (
              <button
                type="button"
                onClick={() => setRadiusKm(undefined)}
                className="inline-flex min-h-10 items-center rounded-xl border border-[#FECACA] bg-white px-4 py-2 text-xs font-bold text-[#B91C1C] hover:bg-[#FFF5F5]"
              >
                Show Any Distance
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {banks.map((bank) => {
            const groupsWithStock = Array.from(
              new Set(
                bank.inventory
                  .filter((i) => i.availableUnits > 0)
                  .map((i) => i.bloodGroup)
              )
            );
            return (
              <article
                key={bank._id}
                className="flex flex-col justify-between rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-full bg-[#FFF5F5] border border-[#FECACA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#B91C1C]">
                        {bank.category}
                      </span>
                      <h2 className="mt-1.5 text-base font-bold text-neutral-900">
                        {bank.bloodBankName}
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-neutral-500">
                        {bank.operatingHours}
                      </p>
                    </div>
                    {bank.distanceKm !== null ? (
                      <span className="shrink-0 rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-bold text-[#B91C1C]">
                        {bank.distanceKm} km
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {groupsWithStock.length > 0 ? (
                      groupsWithStock.map((bg) => (
                        <BloodGroupBadge key={bg} bloodGroup={bg} size="sm" />
                      ))
                    ) : (
                      <span className="rounded-lg bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-700">
                        Live stock not synced — Call blood bank directly
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-neutral-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span>
                        {bank.address}, {bank.city}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <a
                        href={`tel:${bank.phone}`}
                        className="font-semibold text-neutral-800 hover:text-[#DC2626]"
                      >
                        {bank.phone}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span>
                        {bank.lastInventoryUpdate
                          ? `Updated ${formatRelativeTime(bank.lastInventoryUpdate)} • ${
                              bloodGroup || component
                                ? `${bank.matchingUnits} matching units`
                                : `${bank.totalAvailableUnits} portal units`
                            }`
                          : "Verified Bangalore Blood Centre"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#FEE2E2] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedBankId(bank._id)}
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#DC2626] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                  >
                    View Details
                  </button>
                  <a
                    href={googleMapsDirectionsUrl(bank.latitude, bank.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#FECACA] bg-white px-2.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FFF5F5]"
                  >
                    <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Directions</span>
                  </a>
                  <a
                    href={`tel:${bank.phone}`}
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-2.5 py-2 text-xs font-semibold text-neutral-800 hover:bg-[#FEE2E2]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      <ModalDialog
        open={Boolean(selectedBank)}
        onClose={() => setSelectedBankId(null)}
        title={selectedBank?.bloodBankName ?? "Blood Bank Details"}
        description={
          selectedBank
            ? `${selectedBank.address}, ${selectedBank.city} • ${selectedBank.operatingHours}`
            : undefined
        }
      >
        {selectedBank ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FEE2E2] bg-[#FFF5F5] p-3 text-xs">
              <div>
                <p className="font-semibold text-neutral-900">
                  Phone: {selectedBank.phone}
                </p>
                <p className="text-neutral-600">{selectedBank.category}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyLocation(selectedBank)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3 py-1.5 font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Location</span>
              </button>
            </div>

            <div>
              <h2 className="text-sm font-bold text-neutral-900 mb-2">
                Reported Component Inventory
              </h2>
              {selectedBank.inventory.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                  <p className="font-semibold">
                    Live unit counts have not been synced to RaktLink by this facility yet.
                  </p>
                  <p>
                    Call <strong>{selectedBank.phone}</strong> directly to confirm real-time component availability or check{" "}
                    <a
                      href="https://eraktkosh.mohfw.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold underline"
                    >
                      eRaktKosh
                    </a>
                    .
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#FECACA]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFF5F5] text-neutral-700">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-semibold">Group</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Component</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Available</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FEE2E2]">
                      {selectedBank.inventory.map((row) => (
                        <tr key={row._id}>
                          <td className="px-3 py-2 font-bold text-[#B91C1C]">
                            {row.bloodGroup}
                          </td>
                          <td className="px-3 py-2 text-neutral-800">
                            {row.component}
                          </td>
                          <td className="px-3 py-2 font-semibold text-neutral-900">
                            {row.availableUnits} units
                          </td>
                          <td className="px-3 py-2">
                            <InventoryStatusBadge status={row.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <a
                href={googleMapsDirectionsUrl(
                  selectedBank.latitude,
                  selectedBank.longitude
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>
        ) : null}
      </ModalDialog>
    </div>
  );
}
