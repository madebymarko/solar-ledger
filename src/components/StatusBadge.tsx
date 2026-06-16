import { InvoiceStatus, MeterStatus, TenantStatus } from "@/lib/types";

const styles: Record<string, string> = {
  // invoice
  paid: "bg-emerald-100 text-emerald-700",
  partially_paid: "bg-amber-100 text-amber-700",
  overdue: "bg-rose-100 text-rose-700",
  issued: "bg-sky-100 text-sky-700",
  // meter / feed
  reporting: "bg-emerald-100 text-emerald-700",
  stale: "bg-rose-100 text-rose-700",
  fault: "bg-rose-100 text-rose-700",
  // tenant
  active: "bg-emerald-100 text-emerald-700",
  suspended: "bg-ink-200 text-ink-600",
};

const labels: Record<string, string> = {
  paid: "Paid",
  partially_paid: "Partially paid",
  overdue: "Overdue",
  issued: "Issued",
  reporting: "Reporting",
  stale: "Stale",
  fault: "Fault",
  active: "Active",
  suspended: "Suspended",
};

export function StatusBadge({
  status,
}: {
  status: InvoiceStatus | MeterStatus | TenantStatus | string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        styles[status] ?? "bg-ink-100 text-ink-600"
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}
