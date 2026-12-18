import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { CampsExplorer } from "@/components/shared/CampsExplorer";

export default function CampsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <CampsExplorer />
      </main>
      <PublicFooter />
    </div>
  );
}
