import Link from "next/link";
import { ShieldCheck, PhoneCall } from "lucide-react";
import { RaktLinkLogo } from "@/components/brand/RaktLinkLogo";

export function PublicFooter() {
  return (
    <footer className="border-t border-[#FECACA] bg-white text-neutral-700">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <RaktLinkLogo showTagline size="md" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600">
              RaktLink connects consenting blood donors, verified hospitals, and
              licensed blood banks in real time. All donor screening, compatibility
              testing, and blood collection occur exclusively at authorized medical
              facilities.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FFF5F5] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                No direct person-to-person transfusions. Medical verification required.
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold text-neutral-900">Platform</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/find-blood" className="hover:text-[#DC2626]">
                  Find Blood
                </Link>
              </li>
              <li>
                <Link href="/blood-banks" className="hover:text-[#DC2626]">
                  Blood Bank Directory
                </Link>
              </li>
              <li>
                <Link href="/camps" className="hover:text-[#DC2626]">
                  Donation Camps
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#DC2626]">
                  Become a Donor
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#DC2626]">
                  Portal Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold text-neutral-900">Governance &amp; Legal</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/privacy" className="hover:text-[#DC2626]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#DC2626]">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-[#DC2626]">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="hover:text-[#DC2626]">
                  Contact Support
                </Link>
              </li>
            </ul>
            <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
              <PhoneCall className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
              <span>Emergency Medical Helpline: 108 / 112</span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#FEE2E2] pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <p>&copy; 2026 RaktLink Healthcare Network. All rights reserved.</p>
          <p>
            Built with strict consent controls aligned with Indian healthcare &amp; DPDP principles.
          </p>
        </div>
      </div>
    </footer>
  );
}
