"use client";

import { DonorPortalShell } from "@/components/donor/DonorPortalShell";
import { NotificationsPanel } from "@/components/shared/NotificationsPanel";

export default function DonorNotificationsPage() {
  return (
    <DonorPortalShell>
      <NotificationsPanel />
    </DonorPortalShell>
  );
}
