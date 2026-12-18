"use client";

import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { BloodBankExplorer } from "@/components/shared/BloodBankExplorer";

export default function DonorBloodBanksPage() {
  return (
    <DonorPortalShell>
      <BloodBankExplorer
        heading="Nearby Verified Blood Banks"
        subtitle="Discover licensed blood banks, inspect component stock, and get directions."
      />
    </DonorPortalShell>
  );
}
