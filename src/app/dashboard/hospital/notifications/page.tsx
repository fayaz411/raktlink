"use client";

import { HospitalPortalShell } from "@/components/hospital/HospitalPortalShell";
import { NotificationsPanel } from "@/components/shared/NotificationsPanel";

export default function HospitalNotificationsPage() {
  return (
    <HospitalPortalShell>
      <NotificationsPanel />
    </HospitalPortalShell>
  );
}
