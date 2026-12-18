"use client";

import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { DonorProfileSettingsView } from "../profile/page";

export default function DonorSettingsPage() {
  return (
    <DonorPortalShell>
      <DonorProfileSettingsView mode="settings" />
    </DonorPortalShell>
  );
}
