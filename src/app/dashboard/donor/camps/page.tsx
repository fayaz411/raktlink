"use client";

import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { CampsExplorer } from "@/components/shared/CampsExplorer";

export default function DonorCampsPage() {
  return (
    <DonorPortalShell>
      <CampsExplorer />
    </DonorPortalShell>
  );
}
