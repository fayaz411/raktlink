"use client";

import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { BloodBankProfileView } from "../profile/page";

export default function BloodBankSettingsPage() {
  return (
    <BloodBankPortalShell>
      <BloodBankProfileView heading="Blood Bank Settings" />
    </BloodBankPortalShell>
  );
}
