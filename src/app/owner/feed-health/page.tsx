import { Activity, CheckCircle2, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { meters } from "@/data/meters";
import { getTenantByMeter } from "@/data/tenants";
import { NOW } from "@/lib/constants";
import { formatDateTime, relativeTime } from "@/lib/format";

export default function FeedHealthPage() {
  const reporting = meters.filter((m) => m.status === "reporting").length;
  const issues = meters.filter((m) => m.status !== "reporting").length;

  return (
    <div>
      <PageHeader title="Data-feed health" description="Which meters and the inverter are reporting. Stale feeds raise alerts and may affect billing." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Sources reporting" value={`${reporting}/${meters.length}`} icon={<CheckCircle2 size={18} />} accent="emerald" />
        <StatCard label="Sources with issues" value={issues} sub="Stale or faulted" icon={<AlertTriangle size={18} />} accent={issues > 0 ? "rose" : "ink"} />
        <StatCard label="Expected cadence" value="Hourly" sub="Daily minimum for billing" icon={<Activity size={18} />} accent="sky" />
      </div>

      <div className="mt-4 card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Meter ID</th>
                <th className="th">Unit / Source</th>
                <th className="th">Tenant</th>
                <th className="th">Last reading</th>
                <th className="th">Age</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {meters.map((m) => {
                const tenant = getTenantByMeter(m.id);
                return (
                  <tr key={m.id} className={m.status !== "reporting" ? "bg-rose-50/40" : "hover:bg-ink-50"}>
                    <td className="td font-mono text-xs">{m.id}</td>
                    <td className="td">{m.unit}<span className="block text-xs capitalize text-ink-500">{m.source}</span></td>
                    <td className="td">{tenant?.name ?? <span className="text-ink-400">—</span>}</td>
                    <td className="td text-xs">{formatDateTime(m.lastReadingAt)}</td>
                    <td className="td text-xs">{relativeTime(m.lastReadingAt, NOW)}</td>
                    <td className="td"><StatusBadge status={m.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
