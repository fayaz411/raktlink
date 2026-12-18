import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FFF5F5]">
      <PublicNavbar />
      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <article className="rounded-3xl border border-[#FECACA] bg-white p-8 shadow-sm space-y-5">
          <h1 className="text-3xl font-extrabold text-neutral-900">
            RaktLink Privacy Policy
          </h1>
          <p className="text-sm text-neutral-600">
            Effective Date: December 2026 • Designed with applicable Indian healthcare and digital personal data protection principles.
          </p>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">1. Explicit Consent &amp; Data Minimization</h2>
            <p className="text-sm leading-relaxed text-neutral-700">
              RaktLink records explicit, granular consent before sending emergency donation alerts, sharing donor phone numbers with verified hospitals, or accessing GPS coordinates. You may review or revoke any consent at any time from your dashboard Settings.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">2. Location &amp; Patient Privacy</h2>
            <p className="text-sm leading-relaxed text-neutral-700">
              Donors&apos; precise residential addresses and coordinates are never displayed publicly. Hospitals only see approximate distance and city. Patient private live locations are never exposed to donors; donors receive only verified hospital or authorized blood bank addresses after accepting a request.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-neutral-900">3. Security &amp; Auditability</h2>
            <p className="text-sm leading-relaxed text-neutral-700">
              All sessions are protected using HTTP-only signed cookies, server-side role-based authorization, salted PBKDF2 password hashing, rate limiting, and administrative audit logs.
            </p>
          </section>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
