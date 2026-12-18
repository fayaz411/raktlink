"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronDown,
  Droplets,
  HeartHandshake,
  HeartPulse,
  Hospital,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { HeroIllustration } from "@/components/brand/HeroIllustration";
import { CardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { InventoryStatusBadge } from "@/components/shared/StatusBadges";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Does RaktLink automatically decide if I am medically eligible to donate blood?",
    a: "No. RaktLink never automatically classifies anyone as medically eligible. Final medical eligibility, hemoglobin screening, and blood compatibility testing are performed exclusively by authorized medical professionals at licensed hospitals or blood banks.",
  },
  {
    q: "Does RaktLink support direct person-to-person blood transfusions?",
    a: "No. All blood donations, component separation, screening, storage, and transfusions must take place through verified hospitals and licensed blood banks.",
  },
  {
    q: "How is my phone number and live location protected as a donor?",
    a: "Your precise residential location is never publicly displayed. Notifications and contact details are shared only when you have explicitly granted consent, and hospital location details are revealed to you after you accept an emergency request.",
  },
  {
    q: "How are hospitals and blood banks verified on RaktLink?",
    a: "Every hospital and blood bank must submit their medical licence/registration number and supporting verification documents during onboarding. Only administrator-verified facilities can broadcast emergency donor alerts or publish official blood inventory.",
  },
];

export default function LandingPage() {
  const { toast } = useToast();
  const availability = useQuery(api.public.getBloodGroupAvailability);
  const stats = useQuery(api.public.getPlatformStats);
  const bloodBanks = useQuery(api.public.searchPublicBloodBanks, {
    onlyAvailable: false,
  });
  const camps = useQuery(api.public.getPublicDonationCamps, {});
  const submitContact = useMutation(api.public.submitContactMessage);

  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [sendingContact, setSendingContact] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      await submitContact(contactForm);
      setContactForm({ name: "", email: "", subject: "", message: "" });
      toast({
        title: "Message sent",
        description: "Thank you for contacting RaktLink. Our team will respond shortly.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Unable to send message",
        description:
          err instanceof Error ? err.message : "Please check all fields and try again.",
        variant: "error",
      });
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-white">
      <PublicNavbar />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF5F5] via-white to-white py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FECACA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] shadow-xs">
                <HeartPulse className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                <span>Connecting Donors. Saving Lives.</span>
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Every Drop Counts.{" "}
                <span className="text-[#DC2626]">Every Life Matters.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg">
                Connect with nearby blood donors, hospitals and blood banks when every second matters.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/find-blood"
                  className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#DC2626] px-6 py-3 text-sm font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#B91C1C] transition-colors"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Find Blood</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-[#FECACA] bg-white px-6 py-3 text-sm font-bold text-[#B91C1C] shadow-xs hover:bg-[#FFF5F5] transition-colors"
                >
                  <Droplets className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  <span>Become a Donor</span>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#FEE2E2] pt-6 max-w-lg">
                <div>
                  <p className="text-2xl font-extrabold text-neutral-900">
                    {stats ? stats.availableDonors : "—"}
                  </p>
                  <p className="text-xs font-medium text-neutral-500">
                    Available Donors
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#DC2626]">
                    {stats ? stats.totalAvailableUnits : "—"}
                  </p>
                  <p className="text-xs font-medium text-neutral-500">
                    Reported Units
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-neutral-900">
                    {stats ? stats.verifiedBloodBanks + stats.verifiedHospitals : "—"}
                  </p>
                  <p className="text-xs font-medium text-neutral-500">
                    Verified Facilities
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.08 }}
            >
              <HeroIllustration />
            </motion.div>
          </div>
        </section>

        {/* Interactive Blood Group Availability Section */}
        <section
          aria-labelledby="blood-availability-heading"
          className="border-y border-[#FEE2E2] bg-[#FFF5F5]/70 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                  Real-Time Database Availability
                </p>
                <h2
                  id="blood-availability-heading"
                  className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl"
                >
                  Blood Group Availability
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Live counts from verified blood bank inventories and available consenting donors.
                </p>
              </div>
              <Link
                href="/find-blood"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DC2626] hover:text-[#B91C1C]"
              >
                <span>Open Full Blood Search</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {!availability ? (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {availability.map((item) => {
                  const active = selectedGroup === item.bloodGroup;
                  return (
                    <div
                      key={item.bloodGroup}
                      onClick={() =>
                        setSelectedGroup(active ? null : item.bloodGroup)
                      }
                      className={cn(
                        "cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md",
                        active
                          ? "border-[#DC2626] ring-2 ring-[#DC2626]/20"
                          : "border-[#FECACA]"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-xl font-extrabold text-[#B91C1C]">
                          {item.bloodGroup}
                        </span>
                        <InventoryStatusBadge status={item.status} />
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FFF5F5] p-3">
                        <div>
                          <p className="text-[11px] font-medium text-neutral-500">
                            Available Donors
                          </p>
                          <p className="mt-0.5 text-lg font-extrabold text-neutral-900">
                            {item.availableDonors}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-medium text-neutral-500">
                            Reported Units
                          </p>
                          <p className="mt-0.5 text-lg font-extrabold text-[#DC2626]">
                            {item.reportedUnits}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/find-blood?group=${encodeURIComponent(item.bloodGroup)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] transition-colors"
                      >
                        <span>Find {item.bloodGroup} Blood</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* How RaktLink Works */}
        <section id="how-it-works" className="bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                End-to-End Emergency Workflow
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                How RaktLink Works
              </h2>
              <p className="mt-2 text-sm text-neutral-600">
                A synchronized three-portal workflow designed to reduce emergency response time while upholding medical verification and consent.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Request & Verify",
                  desc: "Verified hospitals create emergency requests, or verify user-submitted requests before alerts are dispatched.",
                  icon: Hospital,
                },
                {
                  step: "02",
                  title: "Match Stock & Donors",
                  desc: "RaktLink checks nearby verified blood bank inventory and notifies opted-in, available donors within 5–50 km.",
                  icon: MapPin,
                },
                {
                  step: "03",
                  title: "Consenting Response",
                  desc: "Donors accept or decline in real time. Upon acceptance, they receive verified hospital directions and instructions.",
                  icon: HeartHandshake,
                },
                {
                  step: "04",
                  title: "Clinical Screening & Issue",
                  desc: "Medical professionals perform eligibility & compatibility screening, confirm donation, and update records.",
                  icon: ShieldCheck,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.step}
                    className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/40 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-extrabold text-[#B91C1C]">
                        STEP {card.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-neutral-900">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Nearby Blood Banks */}
        <section className="border-t border-[#FEE2E2] bg-[#FFF5F5]/60 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                  Verified Blood Banks
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Live inventory snapshots from verified regional blood centres.
                </p>
              </div>
              <Link
                href="/blood-banks"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DC2626] hover:text-[#B91C1C]"
              >
                <span>View All Blood Banks</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {!bloodBanks ? (
                <>
                  <CardSkeleton />
                  <CardSkeleton />
                  <CardSkeleton />
                </>
              ) : (
                bloodBanks.slice(0, 3).map((bank) => (
                  <article
                    key={bank._id}
                    className="rounded-2xl border border-[#FECACA] bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-neutral-900">
                        {bank.bloodBankName}
                      </h3>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                        Verified
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {bank.address}, {bank.city}
                    </p>
                    <div className="mt-4 flex items-center justify-between rounded-xl bg-[#FFF5F5] px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-neutral-700">
                        {bank.hasLiveInventory ? "Reported Units" : "Facility Type"}
                      </span>
                      <span className="text-sm font-extrabold text-[#DC2626]">
                        {bank.hasLiveInventory
                          ? `${bank.totalAvailableUnits} units`
                          : bank.category}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-neutral-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                        {bank.phone}
                      </span>
                      <Link
                        href="/blood-banks"
                        className="font-bold text-[#B91C1C] hover:underline"
                      >
                        Inspect Stock
                      </Link>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Upcoming Blood Donation Camps */}
        <section className="border-t border-[#FEE2E2] bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                  Upcoming Blood Donation Camps
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Join an organized voluntary donation drive near you.
                </p>
              </div>
              <Link
                href="/camps"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DC2626] hover:text-[#B91C1C]"
              >
                <span>Explore All Camps</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8">
              {!camps ? (
                <div className="grid gap-4 md:grid-cols-3">
                  <CardSkeleton />
                  <CardSkeleton />
                  <CardSkeleton />
                </div>
              ) : camps.length === 0 ? (
                <div className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/50 p-8 text-center">
                  <Calendar className="mx-auto h-8 w-8 text-[#DC2626]/60" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-bold text-neutral-900">
                    No upcoming camps published on RaktLink yet
                  </h3>
                  <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-neutral-600">
                    Licensed Bangalore blood banks can publish verified drives from the Blood Bank Portal. You can also check today&apos;s Karnataka camp schedule on eRaktKosh.
                  </p>
                  <a
                    href="https://eraktkosh.mohfw.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                  >
                    Check eRaktKosh Camp Schedule
                  </a>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-3">
                  {camps.slice(0, 3).map((camp) => (
                    <article
                      key={camp._id}
                      className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/40 p-5 shadow-xs"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#B91C1C]">
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {camp.campDate} • {camp.startTime}–{camp.endTime}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-neutral-900">
                        {camp.campName}
                      </h3>
                      <p className="mt-1 text-xs text-neutral-600">
                        {camp.venue}, {camp.city}
                      </p>
                      <p className="mt-3 text-xs text-neutral-500 line-clamp-2">
                        {camp.description}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Why Donate Blood & About Us + Platform Statistics */}
        <section id="about" className="border-t border-[#FEE2E2] bg-[#FFF5F5]/60 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                  Why Donate Blood?
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                  One voluntary donation can support multiple emergency patients
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                  Trauma emergencies, obstetric care, thalassemia support, and surgical procedures rely on safe, timely blood components—Whole Blood, Packed Red Blood Cells, Plasma, and Platelets. RaktLink eliminates manual phone-tree delays by connecting verified medical institutions with consenting donors in seconds.
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    "Real-time blood bank component visibility",
                    "Verified hospital emergency verification",
                    "Privacy-first donor consent controls",
                    "Zero direct person-to-person transfusions",
                  ].map((point) => (
                    <div
                      key={point}
                      className="flex items-center gap-2.5 rounded-xl border border-[#FECACA] bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800"
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Platform Statistics */}
              <div className="rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:p-8">
                <h3 className="text-lg font-extrabold text-neutral-900">
                  Live Platform Statistics
                </h3>
                <p className="mt-1 text-xs text-neutral-500">
                  Aggregated directly from RaktLink&apos;s synchronized Convex database.
                </p>
                {!stats ? (
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                      <Users className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                      <p className="mt-2 text-2xl font-extrabold text-neutral-900">
                        {stats.totalRegisteredDonors}
                      </p>
                      <p className="text-xs font-medium text-neutral-600">
                        Registered Donors ({stats.availableDonors} active)
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                      <Building2 className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                      <p className="mt-2 text-2xl font-extrabold text-neutral-900">
                        {stats.verifiedBloodBanks}
                      </p>
                      <p className="text-xs font-medium text-neutral-600">
                        Verified Blood Banks
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                      <Hospital className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                      <p className="mt-2 text-2xl font-extrabold text-neutral-900">
                        {stats.verifiedHospitals}
                      </p>
                      <p className="text-xs font-medium text-neutral-600">
                        Verified Hospitals
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5] p-4">
                      <HeartPulse className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
                      <p className="mt-2 text-2xl font-extrabold text-[#DC2626]">
                        {stats.verifiedDonations + stats.fulfilledRequests}
                      </p>
                      <p className="text-xs font-medium text-neutral-600">
                        Verified Donations &amp; Fulfilled Requests
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ & Contact Us */}
        <section id="faq" className="border-t border-[#FEE2E2] bg-white py-16">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                Frequently Asked Questions
              </h2>
              <div className="mt-6 space-y-3">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5]/40"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-neutral-900"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-[#DC2626] transition-transform",
                            isOpen && "rotate-180"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen ? (
                        <div className="border-t border-[#FEE2E2] px-5 py-3.5 text-sm leading-relaxed text-neutral-600">
                          {item.a}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            <div id="contact" className="rounded-3xl border border-[#FECACA] bg-[#FFF5F5]/50 p-6 sm:p-8">
              <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                Contact Us
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Questions about hospital onboarding, blood bank verification, or donor privacy? Send us a message.
              </p>

              <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1 block text-xs font-semibold text-neutral-800"
                    >
                      Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={contactForm.name}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, name: e.target.value }))
                      }
                      className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1 block text-xs font-semibold text-neutral-800"
                    >
                      Email Address <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, email: e.target.value }))
                      }
                      className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1 block text-xs font-semibold text-neutral-800"
                  >
                    Subject <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    required
                    value={contactForm.subject}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, subject: e.target.value }))
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1 block text-xs font-semibold text-neutral-800"
                  >
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    minLength={10}
                    value={contactForm.message}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, message: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#FECACA] bg-white p-3.5 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingContact}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{sendingContact ? "Sending..." : "Send Message"}</span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
