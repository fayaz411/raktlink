import Link from "next/link";
import { cn } from "@/lib/utils";

interface RaktLinkLogoProps {
  href?: string;
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function RaktLinkLogo({
  href = "/",
  className,
  showTagline = false,
  size = "md",
}: RaktLinkLogoProps) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 34;

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 group", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <defs>
          <linearGradient id="raktDropGrad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="55%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
        </defs>
        {/* Minimal blood drop */}
        <path
          d="M20 3.5C20 3.5 8.5 16.2 8.5 24.2C8.5 30.6 13.65 36 20 36C26.35 36 31.5 30.6 31.5 24.2C31.5 16.2 20 3.5 20 3.5Z"
          fill="url(#raktDropGrad)"
        />
        {/* Heartbeat / connection pulse line with link nodes */}
        <path
          d="M11.5 24.5H15.2L17.4 20.2L20.1 28.4L22.6 22.8L24.4 24.5H28.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="11.5" cy="24.5" r="1.4" fill="#FFFFFF" />
        <circle cx="28.5" cy="24.5" r="1.4" fill="#FFFFFF" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-bold tracking-tight text-neutral-900",
            size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl"
          )}
        >
          Rakt<span className="text-[#DC2626]">Link</span>
        </span>
        {showTagline ? (
          <span className="text-[11px] font-medium tracking-wide text-neutral-500 mt-0.5">
            Connecting Donors. Saving Lives.
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center rounded-lg focus-visible:outline-2">
      {content}
    </Link>
  );
}
