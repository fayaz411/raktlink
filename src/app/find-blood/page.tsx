import { Suspense } from "react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { BloodBankExplorer } from "@/components/shared/BloodBankExplorer";
import { CardSkeleton } from "@/components/ui/Skeleton";

async function FindBloodContent({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  const params = await searchParams;
  return <BloodBankExplorer initialBloodGroup={params.group ?? ""} />;
}

export default function FindBloodPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<CardSkeleton />}>
          <FindBloodContent searchParams={searchParams} />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
