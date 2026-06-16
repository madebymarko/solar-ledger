import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Gauge, Zap, Sun } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Money } from "@/components/CurrencyContext";
import { UsageExplorer, PowerLineChart, SolarShareDonut } from "@/components/charts";
import { getTenant } from "@/data/tenants";
import { getMeter } from "@/data/meters";
import { getTariff } from "@/data/tariffs";
import { invoicesForTenant, arrearsForTenant, paymentsForTenant } from "@/data/invoices";
import { getReadingsInRange } from "@/data/readings";
import { usageSeriesFor } from "@/lib/aggregation";
import { runningChargesForTenant, siteSolarFraction } from "@/lib/metrics";
import { NOW } from "@/lib/constants";
import { formatKwh, formatPower, formatDate, formatTime, formatMoney, relativeTime } from "@/lib/format";

export default async function TenantDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenant = getTenant(id);
  if (!tenant) notFound();

  const meter = getMeter(tenant.meterId)!;
  const tariff = getTariff(tenant.tariffId)!;
  const series = usageSeriesFor(tenant.meterId);
  const running = runningChargesForTenant(tenant.id);
  const arrears = arrearsForTenant(tenant.id);
  const invoices = invoicesForTenant(tenant.id);
  const payments = paymentsForTenant(tenant.id);

  const recent = getReadingsInRange(tenant.meterId, new Date(NOW.getTime() - 24 * 3600000), NOW).map((r) => ({
    label: formatTime(r.timestamp),
    power: r.activePowerW,
  }));
  const latestPower = recent.length ? recent[recent.length - 1].power : 0;

  const fraction = siteSolarFraction();
  const solarKwh = running.consumptionKwh * fraction;
  const gridKwh = running.consumptionKwh * (1 - fraction);

  return (
    <div>
      <Link href="/owner/tenants" className="mb-3 inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800">
        <ArrowLeft size={16} /> All tenants
      </Link>
      <PageHeader
        title={`${tenant.unit} · ${tenant.name}`}
        description={`${tenant.email} · ${tenant.phone} · since ${formatDate(tenant.moveInDate)}`}
        actions={<StatusBadge status={tenant.status} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Live power" value={formatPower(latestPower)} sub={meter.status === "stale" ? "Feed stale" : `Updated ${relativeTime(meter.lastReadingAt, NOW)}`} icon={<Zap size={18} />} accent="sky" />
        <StatCard label="Usage (MTD)" value={formatKwh(running.consumptionKwh)} icon={<Gauge size={18} />} accent="brand" />
        <StatCard label="Running charges (MTD)" value={<Money usd={running.total} />} sub={`Tariff: ${tariff.name}`} icon={<Sun size={18} />} accent="emerald" />
        <StatCard label="Arrears" value={<Money usd={arrears} />} sub={arrears > 0 ? "Outstanding" : "Up to date"} accent={arrears > 0 ? "rose" : "ink"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold text-ink-900">Consumption history</h2>
          <UsageExplorer series={series} />
        </div>
        <div className="card p-4">
          <h2 className="mb-3 font-semibold text-ink-900">Solar vs grid (MTD)</h2>
          <SolarShareDonut solar={solarKwh} grid={gridKwh} />
          <p className="mt-2 text-center text-xs text-ink-500">
            ~{Math.round(fraction * 100)}% of site load met by solar
          </p>
        </div>
      </div>

      <div className="mt-4 card p-4">
        <h2 className="mb-3 font-semibold text-ink-900">Recent power draw (24h)</h2>
        <PowerLineChart data={recent} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <h2 className="border-b border-ink-200 px-4 py-3 font-semibold text-ink-900">Invoices</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-ink-50">
                <tr><th className="th">Invoice</th><th className="th">Period</th><th className="th text-right">Total</th><th className="th">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-ink-50">
                    <td className="td">
                      <Link href={`/owner/billing/${inv.id}`} className="font-medium text-brand-600 hover:underline">{inv.number}</Link>
                    </td>
                    <td className="td text-xs">{formatDate(inv.periodStart)} – {formatDate(inv.periodEnd)}</td>
                    <td className="td text-right">{formatMoney(inv.total, inv.currency)}</td>
                    <td className="td"><StatusBadge status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <h2 className="border-b border-ink-200 px-4 py-3 font-semibold text-ink-900">Payments</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-ink-50">
                <tr><th className="th">Date</th><th className="th">Reference</th><th className="th">Method</th><th className="th text-right">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50">
                    <td className="td">{formatDate(p.date)}</td>
                    <td className="td font-mono text-xs">{p.reference}</td>
                    <td className="td capitalize">{p.method.replace("_", " ")}</td>
                    <td className="td text-right">{formatMoney(p.amount, p.currency)}</td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td className="td text-ink-400" colSpan={4}>No payments recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
