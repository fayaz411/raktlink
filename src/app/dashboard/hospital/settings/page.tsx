"use client";

import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { HospitalProfileView } from "../profile/page";

export default function HospitalSettingsPage() {
  return (
    <HospitalPortalShell>
      <HospitalProfileView heading="Hospital Settings" />
    </HospitalPortalShell>
  );
}
