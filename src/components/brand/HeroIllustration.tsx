"use client";

import { HeartPulse, ShieldCheck, MapPin, Building2 } from "lucide-react";

export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="relative rounded-3xl border border-[#FECACA] bg-white p-6 shadow-xl shadow-red-900/5">
        {/* Top live status bar */}
        <div className="flex items-center justify-between border-b border-[#FEE2E2] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444] opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-[#DC2626]" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
              Live Emergency Network
            </span>
          </div>
          <span className="rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C]">
            Real-Time Sync
          </span>
        </div>

        {/* Center healthcare SVG artwork */}
        <div className="my-5 flex flex-col items-center justify-center rounded-2xl bg-[#FFF5F5] p-6 border border-[#FEE2E2]">
          <svg
            role="img"
            aria-label="RaktLink healthcare network connecting blood banks, hospitals, and consenting donors"
            viewBox="0 0 360 210"
            className="w-full max-w-[330px] h-auto"
          >
            {/* Connection arcs */}
            <path
              d="M72 130 C 110 60, 145 55, 180 86"
              stroke="#FECACA"
              strokeWidth="2.5"
              strokeDasharray="5 5"
              fill="none"
            />
            <path
              d="M288 130 C 250 60, 215 55, 180 86"
              stroke="#FECACA"
              strokeWidth="2.5"
              strokeDasharray="5 5"
              fill="none"
            />
            <path
              d="M90 154 L 270 154"
              stroke="#FEE2E2"
              strokeWidth="2"
              fill="none"
            />

            {/* Central Blood Drop Emblem */}
            <g className="animate-heartbeat" style={{ transformOrigin: "180px 92px" }}>
              <circle cx="180" cy="92" r="46" fill="#FEE2E2" />
              <path
                d="M180 48 C180 48 148 82 148 103 C148 121 162.3 134 180 134 C197.7 134 212 121 212 103 C212 82 180 48 180 48 Z"
                fill="#DC2626"
              />
              <path
                d="M158 104 H168 L173 93 L180 114 L186 98 L190 104 H202"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>

            {/* Left Node: Hospital */}
            <g transform="translate(24, 114)">
              <rect x="0" y="0" width="84" height="58" rx="14" fill="#FFFFFF" stroke="#FECACA" strokeWidth="1.5" />
              <rect x="33" y="11" width="18" height="18" rx="4" fill="#FEE2E2" />
              <path d="M42 15 V25 M37 20 H47" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
              <text x="42" y="45" textAnchor="middle" fill="#171717" fontSize="10" fontWeight="700">
                Hospital
              </text>
            </g>

            {/* Right Node: Blood Bank */}
            <g transform="translate(252, 114)">
              <rect x="0" y="0" width="84" height="58" rx="14" fill="#FFFFFF" stroke="#FECACA" strokeWidth="1.5" />
              <circle cx="42" cy="20" r="9" fill="#FEE2E2" />
              <path d="M42 14 C42 14 37 19 37 22 C37 24.8 39.2 27 42 27 C44.8 27 47 24.8 47 22 C47 19 42 14 42 14 Z" fill="#DC2626" />
              <text x="42" y="45" textAnchor="middle" fill="#171717" fontSize="10" fontWeight="700">
                Blood Bank
              </text>
            </g>

            {/* Bottom pill: Consenting Donors */}
            <g transform="translate(108, 162)">
              <rect x="0" y="0" width="144" height="34" rx="17" fill="#FFFFFF" stroke="#FECACA" strokeWidth="1.5" />
              <circle cx="22" cy="17" r="6" fill="#DC2626" />
              <path d="M19.5 17 L21.3 18.8 L24.8 15.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <text x="82" y="21" textAnchor="middle" fill="#171717" fontSize="10.5" fontWeight="600">
                Verified Donors
              </text>
            </g>
          </svg>
        </div>

        {/* Bottom 3 micro highlights */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/60 px-2.5 py-2.5">
            <Building2 className="mx-auto h-4 w-4 text-[#DC2626]" aria-hidden="true" />
            <p className="mt-1 text-xs font-semibold text-neutral-900">Verified</p>
            <p className="text-[11px] text-neutral-500">Hospitals</p>
          </div>
          <div className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/60 px-2.5 py-2.5">
            <MapPin className="mx-auto h-4 w-4 text-[#DC2626]" aria-hidden="true" />
            <p className="mt-1 text-xs font-semibold text-neutral-900">Radius</p>
            <p className="text-[11px] text-neutral-500">5–50 km GPS</p>
          </div>
          <div className="rounded-xl border border-[#FEE2E2] bg-[#FFF5F5]/60 px-2.5 py-2.5">
            <ShieldCheck className="mx-auto h-4 w-4 text-[#DC2626]" aria-hidden="true" />
            <p className="mt-1 text-xs font-semibold text-neutral-900">Consent</p>
            <p className="text-[11px] text-neutral-500">Privacy-First</p>
          </div>
        </div>
      </div>

      {/* Floating subtle badge */}
      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-neutral-600">
        <HeartPulse className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
        <span>All screening &amp; transfusions happen exclusively at licensed medical centres.</span>
      </div>
    </div>
  );
}
