"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LeafletMapProps, MapMarkerItem } from "./LeafletMap";

function markerColor(kind?: MapMarkerItem["kind"]): string {
  switch (kind) {
    case "hospital":
      return "#B91C1C";
    case "camp":
      return "#EF4444";
    case "user":
      return "#171717";
    case "donor_area":
      return "#F97316";
    default:
      return "#DC2626";
  }
}

function createPinIcon(kind?: MapMarkerItem["kind"]) {
  const color = markerColor(kind);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40" fill="none">
      <path d="M16 2C8.82 2 3 7.82 3 15C3 24.75 16 38 16 38C16 38 29 24.75 29 15C29 7.82 23.18 2 16 2Z" fill="${color}" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="16" cy="14.5" r="5" fill="#FFFFFF"/>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [32, 40],
    iconAnchor: [16, 38],
    popupAnchor: [0, -34],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function LeafletMapInner({
  center = [12.9716, 77.5946],
  zoom = 12,
  markers = [],
  radiusKm,
  radiusCenter,
  interactivePicker = false,
  onPickLocation,
  heightClassName = "h-[340px]",
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  }, [center[0], center[1], zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !interactivePicker || !onPickLocation) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickLocation(
        Math.round(e.latlng.lat * 100000) / 100000,
        Math.round(e.latlng.lng * 100000) / 100000
      );
    };
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [interactivePicker, onPickLocation]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (radiusKm && radiusCenter) {
      L.circle(radiusCenter, {
        radius: radiusKm * 1000,
        color: "#DC2626",
        fillColor: "#FEE2E2",
        fillOpacity: 0.28,
        weight: 1.5,
      }).addTo(group);
    }

    for (const m of markers) {
      const marker = L.marker([m.lat, m.lng], {
        icon: createPinIcon(m.kind),
      }).addTo(group);

      const popupHtml = `
        <div style="min-width:160px;font-family:sans-serif;">
          ${m.badge ? `<span style="display:inline-block;background:#FEE2E2;color:#B91C1C;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;margin-bottom:4px;">${escapeHtml(m.badge)}</span>` : ""}
          <div style="font-weight:700;color:#171717;font-size:13px;">${escapeHtml(m.title)}</div>
          ${m.subtitle ? `<div style="color:#525252;font-size:12px;margin-top:2px;">${escapeHtml(m.subtitle)}</div>` : ""}
        </div>
      `;
      marker.bindPopup(popupHtml);
    }
  }, [markers, radiusKm, radiusCenter]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FECACA] bg-white shadow-sm">
      <div
        ref={containerRef}
        className={`w-full ${heightClassName}`}
        aria-label="Interactive RaktLink healthcare map"
      />
      {interactivePicker ? (
        <div className="border-t border-[#FEE2E2] bg-[#FFF5F5] px-3 py-1.5 text-xs font-medium text-[#B91C1C]">
          Click anywhere on the map to set GPS coordinates.
        </div>
      ) : null}
    </div>
  );
}
