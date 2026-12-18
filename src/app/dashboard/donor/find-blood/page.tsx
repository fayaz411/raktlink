"use client";

import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { BloodBankExplorer } from "@/components/shared/BloodBankExplorer";

export default function DonorFindBloodPage() {
  return (
    <DonorPortalShell>
      <BloodBankExplorer />
    </DonorPortalShell>
  );
}
