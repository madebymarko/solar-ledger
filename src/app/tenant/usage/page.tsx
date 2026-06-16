import { Gauge, Zap, Sun } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { UsageExplorer, SolarShareDonut } from "@/components/charts";
import { requireTenant } from "@/lib/session";
import { usageSeriesFor, consumptionBetween } from "@/lib/aggregation";
import { runningChargesForTenant, siteSolarFraction } from "@/lib/metrics";
import { NOW } from "@/lib/constants";
import { formatKwh } from "@/lib/format";

export default async function TenantUsage() {
  const { tenant } = await requireTenant();
  const series = usageSeriesFor(tenant.meterId);
  const running = runningChargesForTenant(tenant.id);
  const last7 = consumptionBetween(tenant.meterId, new Date(NOW.getTime() - 7 * 86400000), NOW);
  const last30 = consumptionBetween(tenant.meterId, new Date(NOW.getTime() - 30 * 86400000), NOW);
  const fraction = siteSolarFraction();

  return (
    <div>
      <PageHeader title="My usage" description="Your consumption at hourly, daily, weekly and monthly resolution." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="This month" value={formatKwh(running.consumptionKwh)} icon={<Gauge size={18} />} accent="brand" />
        <StatCard label="Last 7 days" value={formatKwh(last7)} icon={<Zap size={18} />} accent="sky" />
        <StatCard label="Last 30 days" value={formatKwh(last30)} icon={<Zap size={18} />} accent="emerald" />
        <StatCard label="Daily average (30d)" value={formatKwh(last30 / 30)} icon={<Gauge size={18} />} accent="ink" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold text-ink-900">Consumption history</h2>
          <UsageExplorer series={series} />
        </div>
        <div className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><Sun size={18} className="text-brand-500" /> Solar vs grid</h2>
          <SolarShareDonut solar={running.consumptionKwh * fraction} grid={running.consumptionKwh * (1 - fraction)} />
          <p className="mt-2 text-center text-xs text-ink-500">~{Math.round(fraction * 100)}% of your energy came from solar this month</p>
        </div>
      </div>
    </div>
  );
}
