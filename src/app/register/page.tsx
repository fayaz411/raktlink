"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import {
  Building2,
  Droplets,
  Eye,
  EyeOff,
  FileUp,
  Hospital,
  LocateFixed,
  ShieldAlert,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { LeafletMap } from "@/components/maps/LeafletMap";
import { useAuth } from "@/components/providers/ConvexClientProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { BLOOD_GROUPS, cn, roleDashboardPath } from "@/lib/utils";

type RegisterRole = "donor" | "hospital" | "blood_bank";

export default function RegisterPage() {
  const router = useRouter();
  const { setClientSession } = useAuth();
  const { toast } = useToast();

  const generateUploadUrl = useMutation(api.auth.generateDocumentUploadUrl);
  const registerDonor = useMutation(api.auth.registerDonor);
  const registerHospital = useMutation(api.auth.registerHospital);
  const registerBloodBank = useMutation(api.auth.registerBloodBank);

  const [role, setRole] = useState<RegisterRole>("donor");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState<
    Array<{
      documentType: string;
      fileName: string;
      storageId: Id<"_storage">;
    }>
  >([]);

  // Common Location State
  const [lat, setLat] = useState<number>(12.9716);
  const [lng, setLng] = useState<number>(77.5946);
  const [locationCaptured, setLocationCaptured] = useState(false);

  // Donor Form State
  const [donor, setDonor] = useState({
    fullName: "",
    phone: "",
    email: "",
    dateOfBirth: "",
    bloodGroup: "O+",
    city: "",
    address: "",
    lastDonationDate: "",
    willingToDonate: true,
    password: "",
    confirmPassword: "",
    consentDonationRequests: true,
    consentContactSharing: false,
    consentLocationAccess: true,
    medicalDisclaimerAccepted: false,
  });

  // Hospital Form State
  const [hospital, setHospital] = useState({
    hospitalName: "",
    licenseNumber: "",
    representativeName: "",
    officialEmail: "",
    phone: "",
    address: "",
    city: "",
    password: "",
    confirmPassword: "",
  });

  // Blood Bank Form State
  const [bloodBank, setBloodBank] = useState({
    bloodBankName: "",
    licenseNumber: "",
    representativeName: "",
    officialEmail: "",
    phone: "",
    address: "",
    city: "",
    operatingHours: "24x7 Emergency & Component Issue",
    password: "",
    confirmPassword: "",
  });

  const activeEmail =
    role === "donor"
      ? donor.email
      : role === "hospital"
        ? hospital.officialEmail
        : bloodBank.officialEmail;

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation unavailable",
        description: "Pick your location on the map below instead.",
        variant: "error",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Math.round(pos.coords.latitude * 100000) / 100000);
        setLng(Math.round(pos.coords.longitude * 100000) / 100000);
        setLocationCaptured(true);
        toast({
          title: "GPS location captured",
          description: "Coordinates updated accurately.",
          variant: "success",
        });
      },
      () => {
        toast({
          title: "Location permission declined",
          description: "You can click on the map to set approximate coordinates.",
          variant: "info",
        });
      }
    );
  };

  const handleDocumentUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const uploadUrl = await generateUploadUrl({
        purpose: "verification_document",
        identifier: activeEmail || "onboarding",
      });
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!res.ok) throw new Error("Upload failed.");
      const json = (await res.json()) as { storageId: Id<"_storage"> };
      setUploadedDocs((prev) => [
        ...prev,
        {
          documentType: "Licence / Registration Document",
          fileName: file.name,
          storageId: json.storageId,
        },
      ]);
      toast({
        title: "Document uploaded",
        description: `${file.name} attached to your verification package.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Document upload failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setUploadingDoc(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (role === "donor") {
        if (donor.password !== donor.confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        const res = await registerDonor({
          fullName: donor.fullName,
          phone: donor.phone,
          email: donor.email,
          dateOfBirth: donor.dateOfBirth,
          bloodGroup: donor.bloodGroup as never,
          city: donor.city,
          address: donor.address,
          latitude:
            donor.consentLocationAccess && locationCaptured ? lat : undefined,
          longitude:
            donor.consentLocationAccess && locationCaptured ? lng : undefined,
          lastDonationDate: donor.lastDonationDate || undefined,
          willingToDonate: donor.willingToDonate,
          password: donor.password,
          consentDonationRequests: donor.consentDonationRequests,
          consentContactSharing: donor.consentContactSharing,
          consentLocationAccess: donor.consentLocationAccess,
          medicalDisclaimerAccepted: donor.medicalDisclaimerAccepted,
        });
        await setClientSession(res.sessionToken, "donor");
        toast({
          title: "Donor account created",
          description: "Welcome to RaktLink!",
          variant: "success",
        });
        router.push(roleDashboardPath("donor"));
      } else if (role === "hospital") {
        if (hospital.password !== hospital.confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        const res = await registerHospital({
          hospitalName: hospital.hospitalName,
          licenseNumber: hospital.licenseNumber,
          representativeName: hospital.representativeName,
          officialEmail: hospital.officialEmail,
          phone: hospital.phone,
          address: hospital.address,
          city: hospital.city,
          latitude: lat,
          longitude: lng,
          password: hospital.password,
          documents: uploadedDocs.length ? uploadedDocs : undefined,
        });
        await setClientSession(res.sessionToken, "hospital");
        toast({
          title: "Hospital registration submitted",
          description: "Your account is pending administrator verification.",
          variant: "success",
        });
        router.push(roleDashboardPath("hospital"));
      } else {
        if (bloodBank.password !== bloodBank.confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        const res = await registerBloodBank({
          bloodBankName: bloodBank.bloodBankName,
          licenseNumber: bloodBank.licenseNumber,
          representativeName: bloodBank.representativeName,
          officialEmail: bloodBank.officialEmail,
          phone: bloodBank.phone,
          address: bloodBank.address,
          city: bloodBank.city,
          latitude: lat,
          longitude: lng,
          operatingHours: bloodBank.operatingHours,
          password: bloodBank.password,
          documents: uploadedDocs.length ? uploadedDocs : undefined,
        });
        await setClientSession(res.sessionToken, "blood_bank");
        toast({
          title: "Blood Bank registration submitted",
          description: "Your account is pending administrator verification.",
          variant: "success",
        });
        router.push(roleDashboardPath("blood_bank"));
      }
    } catch (err) {
      toast({
        title: "Registration error",
        description:
          err instanceof Error ? err.message : "Please review your inputs.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">
            Create Your RaktLink Account
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Choose your portal role to begin. Facility accounts require administrator verification.
          </p>
        </div>

        {/* Three Role Selection Cards */}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              id: "donor" as const,
              title: "User / Donor",
              desc: "Donate blood, request blood, discover blood banks and receive emergency notifications.",
              icon: Droplets,
            },
            {
              id: "hospital" as const,
              title: "Hospital",
              desc: "Create blood requests, contact consenting donors and check blood bank availability.",
              icon: Hospital,
            },
            {
              id: "blood_bank" as const,
              title: "Blood Bank",
              desc: "Manage blood inventory, respond to hospital requests and publish donation camps.",
              icon: Building2,
            },
          ].map((card) => {
            const Icon = card.icon;
            const active = role === card.id;
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setRole(card.id);
                }}
                className={cn(
                  "flex flex-col items-start rounded-2xl border p-5 text-left transition-all",
                  active
                    ? "border-[#DC2626] bg-white ring-2 ring-[#DC2626]/20 shadow-md"
                    : "border-[#FECACA] bg-white/80 hover:bg-white"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-10 w-10 items-center justify-center rounded-xl",
                    active
                      ? "bg-[#DC2626] text-white"
                      : "bg-[#FEE2E2] text-[#B91C1C]"
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-3 text-base font-bold text-neutral-900">
                  {card.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  {card.desc}
                </p>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 rounded-3xl border border-[#FECACA] bg-white p-6 shadow-sm sm:p-8 space-y-6"
        >
          {role === "donor" ? (
            <>
              <div className="border-b border-[#FEE2E2] pb-4">
                <h2 className="text-xl font-bold text-neutral-900">
                  User / Donor Registration
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  All medical eligibility screening is performed exclusively by licensed medical professionals prior to donation.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="d-name" className="mb-1 block text-xs font-semibold">
                    Full Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="d-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={donor.fullName}
                    onChange={(e) => setDonor({ ...donor, fullName: e.target.value })}
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="d-phone" className="mb-1 block text-xs font-semibold">
                    Phone Number <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="d-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={donor.phone}
                    onChange={(e) => setDonor({ ...donor, phone: e.target.value })}
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="d-email" className="mb-1 block text-xs font-semibold">
                    Email Address <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="d-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={donor.email}
                    onChange={(e) => setDonor({ ...donor, email: e.target.value })}
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="d-dob" className="mb-1 block text-xs font-semibold">
                    Date of Birth <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="d-dob"
                    type="date"
                    required
                    autoComplete="bday"
                    value={donor.dateOfBirth}
                    onChange={(e) => setDonor({ ...donor, dateOfBirth: e.target.value })}
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="d-bg" className="mb-1 block text-xs font-semibold">
                    Blood Group <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="d-bg"
                    required
                    value={donor.bloodGroup}
                    onChange={(e) => setDonor({ ...donor, bloodGroup: e.target.value })}
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="d-last" className="mb-1 block text-xs font-semibold">
                    Last Blood Donation Date (optional)
                  </label>
                  <input
                    id="d-last"
                    type="date"
                    value={donor.lastDonationDate}
                    onChange={(e) =>
                      setDonor({ ...donor, lastDonationDate: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="d-city" className="mb-1 block text-xs font-semibold">
                    City <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="d-city"
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={donor.city}
                    onChange={(e) => setDonor({ ...donor, city: e.target.value })}
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="d-willing" className="mb-1 block text-xs font-semibold">
                    Willingness to Donate
                  </label>
                  <select
                    id="d-willing"
                    value={donor.willingToDonate ? "yes" : "no"}
                    onChange={(e) =>
                      setDonor({ ...donor, willingToDonate: e.target.value === "yes" })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] bg-white px-3.5 text-sm"
                  >
                    <option value="yes">Yes, willing to donate during emergencies</option>
                    <option value="no">Not currently available (Patient / Requester only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="d-addr" className="mb-1 block text-xs font-semibold">
                  Address <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="d-addr"
                  rows={2}
                  required
                  autoComplete="street-address"
                  value={donor.address}
                  onChange={(e) => setDonor({ ...donor, address: e.target.value })}
                  className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
                />
                <p className="mt-1 text-[11px] text-neutral-500">
                  Your precise residential address is never displayed publicly to hospitals or other users.
                </p>
              </div>
            </>
          ) : role === "hospital" ? (
            <>
              <div className="border-b border-[#FEE2E2] pb-4">
                <h2 className="text-xl font-bold text-neutral-900">
                  Hospital Registration
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Hospital accounts require administrator verification before sending emergency donor notifications.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="h-name" className="mb-1 block text-xs font-semibold">
                    Hospital Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="h-name"
                    type="text"
                    required
                    value={hospital.hospitalName}
                    onChange={(e) =>
                      setHospital({ ...hospital, hospitalName: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="h-lic" className="mb-1 block text-xs font-semibold">
                    Registration / Licence Number <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="h-lic"
                    type="text"
                    required
                    value={hospital.licenseNumber}
                    onChange={(e) =>
                      setHospital({ ...hospital, licenseNumber: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="h-rep" className="mb-1 block text-xs font-semibold">
                    Authorized Representative Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="h-rep"
                    type="text"
                    required
                    value={hospital.representativeName}
                    onChange={(e) =>
                      setHospital({ ...hospital, representativeName: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="h-email" className="mb-1 block text-xs font-semibold">
                    Official Email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="h-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={hospital.officialEmail}
                    onChange={(e) =>
                      setHospital({ ...hospital, officialEmail: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="h-phone" className="mb-1 block text-xs font-semibold">
                    Phone Number <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="h-phone"
                    name="tel"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={hospital.phone}
                    onChange={(e) =>
                      setHospital({ ...hospital, phone: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="h-city" className="mb-1 block text-xs font-semibold">
                    City <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="h-city"
                    type="text"
                    required
                    value={hospital.city}
                    onChange={(e) =>
                      setHospital({ ...hospital, city: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="h-addr" className="mb-1 block text-xs font-semibold">
                  Hospital Address <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="h-addr"
                  rows={2}
                  required
                  value={hospital.address}
                  onChange={(e) =>
                    setHospital({ ...hospital, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
                />
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-[#FEE2E2] pb-4">
                <h2 className="text-xl font-bold text-neutral-900">
                  Blood Bank Registration
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Only verified blood banks can publish official blood inventory and camps.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="b-name" className="mb-1 block text-xs font-semibold">
                    Blood Bank Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-name"
                    type="text"
                    required
                    value={bloodBank.bloodBankName}
                    onChange={(e) =>
                      setBloodBank({ ...bloodBank, bloodBankName: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="b-lic" className="mb-1 block text-xs font-semibold">
                    Licence Number <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-lic"
                    type="text"
                    required
                    value={bloodBank.licenseNumber}
                    onChange={(e) =>
                      setBloodBank({ ...bloodBank, licenseNumber: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="b-rep" className="mb-1 block text-xs font-semibold">
                    Authorized Representative <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-rep"
                    type="text"
                    required
                    value={bloodBank.representativeName}
                    onChange={(e) =>
                      setBloodBank({
                        ...bloodBank,
                        representativeName: e.target.value,
                      })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="b-email" className="mb-1 block text-xs font-semibold">
                    Official Email <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={bloodBank.officialEmail}
                    onChange={(e) =>
                      setBloodBank({ ...bloodBank, officialEmail: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="b-phone" className="mb-1 block text-xs font-semibold">
                    Contact Number <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-phone"
                    name="tel"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={bloodBank.phone}
                    onChange={(e) =>
                      setBloodBank({ ...bloodBank, phone: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="b-hours" className="mb-1 block text-xs font-semibold">
                    Operating Hours <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-hours"
                    type="text"
                    required
                    value={bloodBank.operatingHours}
                    onChange={(e) =>
                      setBloodBank({ ...bloodBank, operatingHours: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="b-city" className="mb-1 block text-xs font-semibold">
                    City <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="b-city"
                    type="text"
                    required
                    value={bloodBank.city}
                    onChange={(e) =>
                      setBloodBank({ ...bloodBank, city: e.target.value })
                    }
                    className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="b-addr" className="mb-1 block text-xs font-semibold">
                  Blood Bank Address <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="b-addr"
                  rows={2}
                  required
                  value={bloodBank.address}
                  onChange={(e) =>
                    setBloodBank({ ...bloodBank, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#FECACA] p-3 text-sm"
                />
              </div>
            </>
          )}

          {/* Location Picker (GPS + Map) */}
          <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">
                  Location Coordinates
                </h3>
                <p className="text-xs text-neutral-600">
                  {role === "donor"
                    ? "Optional — used only with consent for nearby emergency radius matching."
                    : "Required — used to show verified facility directions and compute donor distance."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDetectLocation}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
                <span>Detect Current Location</span>
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-lat" className="mb-1 block text-[11px] font-semibold">
                  Latitude
                </label>
                <input
                  id="reg-lat"
                  type="text"
                  inputMode="decimal"
                  value={lat}
                  onChange={(e) => {
                    const n = parseFloat(e.target.value);
                    if (!Number.isNaN(n)) {
                      setLat(n);
                      setLocationCaptured(true);
                    }
                  }}
                  className="min-h-10 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label htmlFor="reg-lng" className="mb-1 block text-[11px] font-semibold">
                  Longitude
                </label>
                <input
                  id="reg-lng"
                  type="text"
                  inputMode="decimal"
                  value={lng}
                  onChange={(e) => {
                    const n = parseFloat(e.target.value);
                    if (!Number.isNaN(n)) {
                      setLng(n);
                      setLocationCaptured(true);
                    }
                  }}
                  className="min-h-10 w-full rounded-xl border border-[#FECACA] bg-white px-3 text-xs"
                />
              </div>
            </div>
            <LeafletMap
              center={[lat, lng]}
              zoom={12}
              interactivePicker
              onPickLocation={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
                setLocationCaptured(true);
              }}
              markers={[
                {
                  id: "selected",
                  lat,
                  lng,
                  title: "Selected Location",
                  kind: role === "donor" ? "user" : role,
                },
              ]}
              heightClassName="h-[220px]"
            />
          </div>

          {/* Verification Documents for Hospital & Blood Bank */}
          {role !== "donor" ? (
            <div className="rounded-2xl border border-[#FEE2E2] bg-[#FFF5F5]/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    Verification Documents
                  </h3>
                  <p className="text-xs text-neutral-600">
                    Upload your State Blood Transfusion Council / Clinical Establishment licence (PDF, PNG, JPG).
                  </p>
                </div>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-white border border-[#FECACA] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]">
                  <FileUp className="h-4 w-4" aria-hidden="true" />
                  <span>{uploadingDoc ? "Uploading..." : "Upload Document"}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleDocumentUpload}
                    disabled={uploadingDoc}
                    className="visually-hidden"
                  />
                </label>
              </div>
              {uploadedDocs.length > 0 ? (
                <ul className="space-y-1 text-xs text-neutral-700">
                  {uploadedDocs.map((doc) => (
                    <li
                      key={doc.storageId}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 border border-[#FEE2E2]"
                    >
                      <span className="font-medium">{doc.fileName}</span>
                      <span className="text-emerald-700 font-semibold">Attached</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {/* Password Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="reg-pass" className="text-xs font-semibold">
                  Password <span aria-hidden="true">*</span>
                </label>
                <button
                  type="button"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((s) => !s)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-600"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>
              <input
                id="reg-pass"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                aria-describedby="pass-hint"
                value={
                  role === "donor"
                    ? donor.password
                    : role === "hospital"
                      ? hospital.password
                      : bloodBank.password
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (role === "donor") setDonor({ ...donor, password: val });
                  else if (role === "hospital")
                    setHospital({ ...hospital, password: val });
                  else setBloodBank({ ...bloodBank, password: val });
                }}
                className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
              />
              <p id="pass-hint" className="mt-1 text-[11px] text-neutral-500">
                Minimum 8 characters.
              </p>
            </div>
            <div>
              <label htmlFor="reg-confirm" className="mb-1 block text-xs font-semibold">
                Confirm Password <span aria-hidden="true">*</span>
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={
                  role === "donor"
                    ? donor.confirmPassword
                    : role === "hospital"
                      ? hospital.confirmPassword
                      : bloodBank.confirmPassword
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (role === "donor")
                    setDonor({ ...donor, confirmPassword: val });
                  else if (role === "hospital")
                    setHospital({ ...hospital, confirmPassword: val });
                  else setBloodBank({ ...bloodBank, confirmPassword: val });
                }}
                className="min-h-12 w-full rounded-xl border border-[#FECACA] px-3.5 text-sm"
              />
            </div>
          </div>

          {/* Explicit Donor Consent & Medical Eligibility Disclaimer */}
          {role === "donor" ? (
            <fieldset className="rounded-2xl border border-[#FECACA] bg-[#FFF5F5] p-4 space-y-3">
              <legend className="px-2 text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                Explicit Consent &amp; Medical Disclaimer
              </legend>

              <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={donor.consentDonationRequests}
                  onChange={(e) =>
                    setDonor({
                      ...donor,
                      consentDonationRequests: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#DC2626]"
                />
                <span>
                  I consent to receive verified emergency blood donation requests matching my blood group and city/radius.
                </span>
              </label>

              <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={donor.consentContactSharing}
                  onChange={(e) =>
                    setDonor({
                      ...donor,
                      consentContactSharing: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#DC2626]"
                />
                <span>
                  I consent to share my phone number with verified hospitals when they search donors or when I accept a blood request.
                </span>
              </label>

              <label className="flex items-start gap-3 text-xs text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={donor.consentLocationAccess}
                  onChange={(e) =>
                    setDonor({
                      ...donor,
                      consentLocationAccess: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#DC2626]"
                />
                <span>
                  I consent to use my approximate location for emergency radius matching (exact home coordinates are never shown publicly).
                </span>
              </label>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={donor.medicalDisclaimerAccepted}
                    onChange={(e) =>
                      setDonor({
                        ...donor,
                        medicalDisclaimerAccepted: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-[#DC2626]"
                  />
                  <span className="leading-relaxed">
                    <strong className="inline-flex items-center gap-1">
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Medical Screening Acknowledgement <span aria-hidden="true">*</span>:
                    </strong>{" "}
                    I understand that RaktLink does not determine medical eligibility to donate blood. Final eligibility, screening, and compatibility testing are performed exclusively by authorized medical professionals at licensed facilities.
                  </span>
                </label>
              </div>
            </fieldset>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#DC2626] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#B91C1C] disabled:opacity-60"
          >
            {submitting ? "Creating Account..." : "Complete Registration"}
          </button>

          <p className="text-center text-xs text-neutral-600">
            Already registered?{" "}
            <Link href="/login" className="font-bold text-[#DC2626] hover:underline">
              Sign in to your portal
            </Link>
          </p>
        </form>
      </main>

      <PublicFooter />
    </div>
  );
}
