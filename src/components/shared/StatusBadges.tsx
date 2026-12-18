import { cn } from "@/lib/utils";

export function BloodGroupBadge({
  bloodGroup,
  size = "md",
}: {
  bloodGroup: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEE2E2] font-extrabold text-[#B91C1C]",
        size === "sm"
          ? "px-2 py-0.5 text-xs"
          : size === "lg"
            ? "h-12 w-12 text-lg"
            : "px-3 py-1 text-sm"
      )}
    >
      {bloodGroup}
    </span>
  );
}

export function UrgencyBadge({
  urgency,
}: {
  urgency: "Normal" | "Urgent" | "Critical";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold",
        urgency === "Critical"
          ? "bg-[#DC2626] text-white"
          : urgency === "Urgent"
            ? "bg-amber-100 text-amber-800 border border-amber-300"
            : "bg-neutral-100 text-neutral-700 border border-neutral-200"
      )}
    >
      {urgency}
    </span>
  );
}

export function InventoryStatusBadge({
  status,
}: {
  status: "available" | "low_stock" | "out_of_stock" | "Available" | "Low Stock" | "Out of Stock";
}) {
  const normalized = status.toLowerCase().replace(" ", "_");
  if (normalized === "available") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        Available
      </span>
    );
  }
  if (normalized === "low_stock") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Low Stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-[#B91C1C]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
      Out of Stock
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-800 border-amber-200",
    Active: "bg-red-50 text-[#B91C1C] border-red-200",
    "Donor Accepted": "bg-sky-50 text-sky-800 border-sky-200",
    "Donation Scheduled": "bg-indigo-50 text-indigo-800 border-indigo-200",
    Fulfilled: "bg-emerald-50 text-emerald-800 border-emerald-200",
    Cancelled: "bg-neutral-100 text-neutral-600 border-neutral-200",
    Expired: "bg-neutral-100 text-neutral-500 border-neutral-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        map[status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200"
      )}
    >
      {status}
    </span>
  );
}
