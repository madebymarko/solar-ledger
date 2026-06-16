import { ReactNode } from "react";

export function StatCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  accent?: "brand" | "emerald" | "sky" | "rose" | "ink";
}) {
  const accents: Record<string, string> = {
    brand: "text-brand-600 bg-brand-50",
    emerald: "text-emerald-600 bg-emerald-50",
    sky: "text-sky-600 bg-sky-50",
    rose: "text-rose-600 bg-rose-50",
    ink: "text-ink-600 bg-ink-100",
  };
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="stat-label">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-ink-500">{sub}</p>}
        </div>
        {icon && (
          <div className={`rounded-lg p-2 ${accents[accent ?? "ink"]}`}>{icon}</div>
        )}
      </div>
    </div>
  );
}
