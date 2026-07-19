import { Gauge, Zap, Sun, BatteryCharging, PlugZap, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import {
  UsageExplorer,
  MetricExplorer,
  SolarShareDonut,
  SolarShareExplorer,
  type UsageSeries,
} from "@/components/charts";
import { requireTenant } from "@/lib/session";
import { usageSeriesFor, consumptionBetween } from "@/lib/aggregation";
import { runningChargesForTenant, siteSolarFraction } from "@/lib/metrics";
import { NOW } from "@/lib/constants";
import { formatKwh } from "@/lib/format";
import { isDeyeMeter, loadDeyeMetrics, type DeyeMetrics } from "@/lib/deye";

// Chart colours reuse the palette already established in charts.tsx:
// amber = solar, brand orange = consumption, ink = grid, emerald = battery.
const COLORS = {
  production: "#f59e0b",
  consumption: "#ea580c",
  grid: "#64748b",
  battery: "#059669",
} as const;

const sumOf = (s: UsageSeries, n: number) =>
  s.day.slice(-n).reduce((total, p) => total + p.kwh, 0);

/** Deye reports null for flows it has no reading for — never show that as 0. */
const watts = (v: number | null) => (v === null ? "—" : `${Math.round(v)} W`);

export default async function TenantUsage() {
  const { tenant } = await requireTenant();

  // Tenants on a live Deye feed take a different data path; everyone else keeps
  // reading the in-memory seed generator exactly as before.
  const deye = isDeyeMeter(tenant.meterId) ? await loadDeyeMetrics() : null;

  if (isDeyeMeter(tenant.meterId)) {
    return deye ? <LiveUsage metrics={deye} /> : <FeedUnavailable />;
  }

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

function LiveUsage({ metrics }: { metrics: DeyeMetrics }) {
  const { snapshot, split } = metrics;

  const last7 = sumOf(metrics.consumption, 7);
  const last30 = sumOf(metrics.consumption, 30);
  const produced30 = sumOf(metrics.production, 30);

  return (
    <div>
      <PageHeader
        title="My usage"
        description="Live from your Deye inverter — hourly, daily, weekly and monthly."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Last 7 days" value={formatKwh(last7)} icon={<Gauge size={18} />} accent="brand" />
        <StatCard label="Last 30 days" value={formatKwh(last30)} icon={<Zap size={18} />} accent="sky" />
        <StatCard label="Solar produced (30d)" value={formatKwh(produced30)} icon={<Sun size={18} />} accent="emerald" />
        <StatCard label="Battery" value={snapshot.batterySOC === null ? "—" : `${Math.round(snapshot.batterySOC)}%`} icon={<BatteryCharging size={18} />} accent="ink" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Solar production" icon={<Sun size={18} className="text-amber-500" />}>
          <MetricExplorer series={metrics.production} color={COLORS.production} name="Production" />
        </ChartCard>

        <ChartCard title="Consumption" icon={<Gauge size={18} className="text-brand-500" />}>
          <MetricExplorer series={metrics.consumption} color={COLORS.consumption} name="Consumption" />
        </ChartCard>

        <ChartCard title="Grid usage" icon={<PlugZap size={18} className="text-ink-500" />}>
          <MetricExplorer series={metrics.grid} color={COLORS.grid} name="From grid" />
        </ChartCard>

        <ChartCard title="Battery charge" icon={<BatteryCharging size={18} className="text-emerald-600" />}>
          <MetricExplorer
            series={metrics.battery}
            color={COLORS.battery}
            name="State of charge"
            unit="%"
            decimals={0}
            domain={[0, 100]}
          />
          <p className="mt-2 text-xs text-ink-500">
            Average state of charge per interval. Monthly view covers the last 30 days only.
          </p>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900">
            <Sun size={18} className="text-brand-500" /> Solar vs grid
          </h2>
          <SolarShareExplorer series={split} />
        </div>

        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold text-ink-900">Right now</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <LiveStat label="Producing" value={watts(snapshot.generationW)} />
            <LiveStat label="Using" value={watts(snapshot.consumptionW)} />
            <LiveStat label="From grid" value={watts(snapshot.gridImportW)} />
            <LiveStat label="To grid" value={watts(snapshot.gridExportW)} />
          </dl>
          {snapshot.lastUpdate && (
            <p className="mt-3 text-xs text-ink-500">
              Inverter last reported {snapshot.lastUpdate.toLocaleString("en-GB")}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function ChartCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-4">
      <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900">
        {icon} {title}
      </h2>
      {children}
    </div>
  );
}

function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="stat-label">{label}</dt>
      <dd className="mt-1 text-lg font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

function FeedUnavailable() {
  return (
    <div>
      <PageHeader title="My usage" description="Live from your Deye inverter." />
      <div className="card flex items-start gap-3 p-4">
        <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-500" />
        <div>
          <h2 className="font-semibold text-ink-900">Live feed unavailable</h2>
          <p className="mt-1 text-sm text-ink-600">
            We could not reach the Deye Cloud service for this meter. Historical charts will
            reappear once the connection is restored — no data has been lost.
          </p>
        </div>
      </div>
    </div>
  );
}
