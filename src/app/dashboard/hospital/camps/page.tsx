"use client";

import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { CampsExplorer } from "@/components/shared/CampsExplorer";

export default function HospitalCampsPage() {
  return (
    <HospitalPortalShell>
      <CampsExplorer />
    </HospitalPortalShell>
  );
}
