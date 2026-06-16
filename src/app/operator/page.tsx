import Link from "next/link";
import { CheckCircle2, AlertTriangle, Activity, Copy, ShieldAlert, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { meters } from "@/data/meters";
import { getTenantByMeter } from "@/data/tenants";
import { ingestionLog } from "@/data/feedHealth";
import { notificationsForOperator } from "@/data/notifications";
import { NOW } from "@/lib/constants";
import { formatDateTime, relativeTime } from "@/lib/format";

export default function OperatorHome() {
  const reporting = meters.filter((m) => m.status === "reporting").length;
  const stale = meters.filter((m) => m.status !== "reporting");
  const accepted = ingestionLog.filter((l) => l.status === "accepted").reduce((a, l) => a + l.records, 0);
  const duplicates = ingestionLog.filter((l) => l.status === "duplicate").reduce((a, l) => a + l.records, 0);
  const quarantined = ingestionLog.filter((l) => l.status === "quarantined").reduce((a, l) => a + l.records, 0);
  const alerts = notificationsForOperator();

  return (
    <div>
      <PageHeader title="Feed status" description="Monitor ingestion and data-feed health. Read-only — no billing actions." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sources reporting" value={`${reporting}/${meters.length}`} icon={<CheckCircle2 size={18} />} accent="emerald" />
        <StatCard label="Records accepted (recent)" value={accepted} icon={<Activity size={18} />} accent="sky" />
        <StatCard label="Duplicates ignored" value={duplicates} sub="Idempotent ingestion" icon={<Copy size={18} />} accent="ink" />
        <StatCard label="Quarantined" value={quarantined} sub="Failed validation" icon={<ShieldAlert size={18} />} accent={quarantined > 0 ? "rose" : "ink"} />
      </div>

      {stale.length > 0 && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center gap-2 font-medium text-rose-700">
            <AlertTriangle size={18} /> {stale.length} feed(s) need attention
          </div>
          <ul className="mt-2 space-y-1 text-sm text-rose-700">
            {stale.map((m) => (
              <li key={m.id}>
                <span className="font-mono">{m.id}</span> ({m.unit}) — last reading {relativeTime(m.lastReadingAt, NOW)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
            <h2 className="font-semibold text-ink-900">Meters &amp; inverter</h2>
            <Link href="/operator/ingestion" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
              Ingestion log <ArrowRight size={14} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-ink-50">
                <tr><th className="th">Meter ID</th><th className="th">Source</th><th className="th">Tenant</th><th className="th">Last reading</th><th className="th">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {meters.map((m) => (
                  <tr key={m.id} className={m.status !== "reporting" ? "bg-rose-50/40" : "hover:bg-ink-50"}>
                    <td className="td font-mono text-xs">{m.id}</td>
                    <td className="td capitalize">{m.source}</td>
                    <td className="td">{getTenantByMeter(m.id)?.name ?? <span className="text-ink-400">—</span>}</td>
                    <td className="td text-xs">{formatDateTime(m.lastReadingAt)}</td>
                    <td className="td"><StatusBadge status={m.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="mb-3 font-semibold text-ink-900">Operator alerts</h2>
          <div className="space-y-3">
            {alerts.map((a) => (
              <div key={a.id} className="flex gap-2">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-500" />
                <div>
                  <p className="text-sm font-medium text-ink-800">{a.title}</p>
                  <p className="text-xs text-ink-500">{a.body}</p>
                </div>
              </div>
            ))}
            {alerts.length === 0 && <p className="text-sm text-ink-400">No alerts.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
