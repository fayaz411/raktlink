import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />
      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <article className="rounded-3xl border border-[#FECACA] bg-white p-8 shadow-sm space-y-5">
          <h1 className="text-3xl font-extrabold text-neutral-900">
            RaktLink Terms of Service
          </h1>
          <p className="text-sm text-neutral-600">
            Effective Date: December 2026
          </p>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">1. Authorized Medical Facilities Only</h2>
            <p className="text-sm leading-relaxed text-neutral-700">
              RaktLink does not facilitate direct person-to-person blood transfusions. All blood collection, donor screening, cross-matching, storage, and transfusions must occur exclusively at verified hospitals and licensed blood banks.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">2. Medical Eligibility Disclaimer</h2>
            <p className="text-sm leading-relaxed text-neutral-700">
              RaktLink does not automatically classify any individual as medically eligible to donate blood. Final clinical eligibility is determined on-site by authorized medical professionals prior to donation.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">3. Institutional Verification</h2>
            <p className="text-sm leading-relaxed text-neutral-700">
              Hospitals and blood banks must provide accurate registration/licence numbers and valid verification documentation. Fraudulent requests or unverified inventory claims are subject to immediate suspension and audit review.
            </p>
          </section>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
