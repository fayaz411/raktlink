import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { BloodBankExplorer } from "@/components/shared/BloodBankExplorer";

export default function BloodBanksPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <BloodBankExplorer
          heading="Verified Blood Bank Directory"
          subtitle="Browse licensed blood banks, inspect real-time component inventory, and get directions."
        />
      </main>
      <PublicFooter />
    </div>
  );
}
