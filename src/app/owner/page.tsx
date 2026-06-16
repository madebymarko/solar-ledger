import Link from "next/link";
import { DollarSign, Zap, Sun, AlertTriangle, TrendingUp, ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { Money } from "@/components/CurrencyContext";
import { StatusBadge } from "@/components/StatusBadge";
import { ConsumptionBarChart, GenerationAreaChart } from "@/components/charts";
import { ownerTotals, tenantSummaries } from "@/lib/metrics";
import { bucketGeneration } from "@/lib/aggregation";
import { notificationsForOwner } from "@/data/notifications";
import { NOW } from "@/lib/constants";
import { formatKwh, formatDate } from "@/lib/format";

export default function OwnerDashboard() {
  const totals = ownerTotals();
  const summaries = tenantSummaries();
  const gen = bucketGeneration(new Date(NOW.getTime() - 30 * 86400000), NOW, "day");
  const consumptionByTenant = summaries.map((s) => ({ label: s.tenant.unit.replace("Unit ", ""), kwh: s.mtdKwh }));
  const alerts = notificationsForOwner().filter((n) => !n.read).slice(0, 4);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={`Property overview · ${formatDate(NOW)} · ${totals.tenantsActive}/${totals.tenantsTotal} units active`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue collected"
          value={<Money usd={totals.revenueCollected} />}
          sub={<>Invoiced <Money usd={totals.invoicedTotal} /></>}
          icon={<DollarSign size={18} />}
          accent="emerald"
        />
        <StatCard
          label="Outstanding (arrears)"
          value={<Money usd={totals.outstanding} />}
          sub="Overdue + partially paid"
          icon={<AlertTriangle size={18} />}
          accent="rose"
        />
        <StatCard
          label="Consumption (MTD)"
          value={formatKwh(totals.mtdConsumptionKwh)}
          sub="Across all sub-meters"
          icon={<Zap size={18} />}
          accent="sky"
        />
        <StatCard
          label="Solar generation (30d)"
          value={formatKwh(totals.generation30dKwh)}
          sub={<>Today {formatKwh(totals.generationTodayKwh)}</>}
          icon={<Sun size={18} />}
          accent="brand"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold text-ink-900">Consumption this month by unit</h2>
            <TrendingUp size={18} className="text-ink-400" />
          </div>
          <ConsumptionBarChart data={consumptionByTenant} />
        </div>
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold text-ink-900">Solar generation (last 30 days)</h2>
            <Sun size={18} className="text-ink-400" />
          </div>
          <GenerationAreaChart data={gen} />
          <p className="mt-2 text-xs text-ink-500">
            Grid import {formatKwh(totals.gridImport30dKwh)} · export {formatKwh(totals.gridExport30dKwh)} (30d)
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Per-tenant table */}
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
            <h2 className="font-semibold text-ink-900">Tenants</h2>
            <Link href="/owner/tenants" className="text-sm font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-ink-50">
                <tr>
                  <th className="th">Unit / Tenant</th>
                  <th className="th text-right">MTD usage</th>
                  <th className="th text-right">MTD charge</th>
                  <th className="th text-right">Arrears</th>
                  <th className="th">Feed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {summaries.map((s) => (
                  <tr key={s.tenant.id} className="hover:bg-ink-50">
                    <td className="td">
                      <Link href={`/owner/tenants/${s.tenant.id}`} className="group flex items-center gap-1 font-medium text-ink-900">
                        {s.tenant.unit}
                        <ArrowUpRight size={14} className="text-ink-300 group-hover:text-brand-600" />
                      </Link>
                      <span className="text-xs text-ink-500">{s.tenant.name}</span>
                    </td>
                    <td className="td text-right">{formatKwh(s.mtdKwh)}</td>
                    <td className="td text-right"><Money usd={s.mtdCharge} /></td>
                    <td className="td text-right">
                      {s.arrears > 0 ? <span className="font-medium text-rose-600"><Money usd={s.arrears} /></span> : <span className="text-ink-400">—</span>}
                    </td>
                    <td className="td"><StatusBadge status={s.meterStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Alerts */}
        <div className="card p-4">
          <h2 className="mb-3 font-semibold text-ink-900">Alerts</h2>
          <div className="space-y-3">
            {alerts.map((a) => (
              <div key={a.id} className="flex gap-3">
                <span className="mt-0.5 text-rose-500">
                  <AlertTriangle size={16} />
                </span>
                <div>
                  <p className="text-sm font-medium text-ink-800">{a.title}</p>
                  <p className="text-xs text-ink-500">{a.body}</p>
                </div>
              </div>
            ))}
            {alerts.length === 0 && <p className="text-sm text-ink-500">No new alerts.</p>}
          </div>
          <Link href="/owner/notifications" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">
            All notifications →
          </Link>
        </div>
      </div>
    </div>
  );
}
