"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Skeleton";

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  badge?: string;
  kind?: "blood_bank" | "hospital" | "camp" | "user" | "donor_area";
}

export interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarkerItem[];
  radiusKm?: number;
  radiusCenter?: [number, number];
  interactivePicker?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  heightClassName?: string;
}

const LeafletMapInner = dynamic(() => import("./LeafletMapInner"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-[320px] w-full rounded-2xl border border-[#FECACA]" />
  ),
});

export function LeafletMap(props: LeafletMapProps) {
  return <LeafletMapInner {...props} />;
}
