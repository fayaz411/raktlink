"use client";

import { BloodBankPortalShell } from "@/components/blood-bank/BloodBankPortalShell";
import { NotificationsPanel } from "@/components/shared/NotificationsPanel";

export default function BloodBankNotificationsPage() {
  return (
    <BloodBankPortalShell>
      <NotificationsPanel />
    </BloodBankPortalShell>
  );
}
