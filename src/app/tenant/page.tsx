import Link from "next/link";
import { Zap, Gauge, Wallet, Sun, ArrowRight, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { Money } from "@/components/CurrencyContext";
import { StatusBadge } from "@/components/StatusBadge";
import { ConsumptionBarChart, PowerLineChart, MetricBarChart } from "@/components/charts";
import { NotificationList } from "@/components/NotificationList";
import { requireTenant } from "@/lib/session";
import { getMeter } from "@/data/meters";
import { getTariff } from "@/data/tariffs";
import { getReadingsInRange } from "@/data/readings";
import { invoicesForTenant, arrearsForTenant } from "@/data/invoices";
import { notificationsForTenant } from "@/data/notifications";
import { bucketConsumption } from "@/lib/aggregation";
import { runningChargesForTenant, siteSolarFraction } from "@/lib/metrics";
import { NOW } from "@/lib/constants";
import { formatKwh, formatPower, relativeTime, formatDate, formatMoney } from "@/lib/format";
import { isDeyeMeter, loadDeyeMetrics } from "@/lib/deye";

export default async function TenantHome() {
  const { tenant } = await requireTenant();
  // Live Deye feed for this meter, or null for seeded tenants / API failure.
  const deye = isDeyeMeter(tenant.meterId) ? await loadDeyeMetrics() : null;
  // Deye-backed meter with no live data: the seed generator has nothing for it,
  // so every figure below would read 0 and look like genuine zero usage.
  const feedDown = isDeyeMeter(tenant.meterId) && !deye;
  const meter = getMeter(tenant.meterId)!;
  const tariff = getTariff(tenant.tariffId)!;
  const running = runningChargesForTenant(tenant.id);
  const arrears = arrearsForTenant(tenant.id);

  const today =
    deye?.consumption.hour ??
    bucketConsumption(tenant.meterId, new Date(NOW.getTime() - 24 * 3600000), NOW, "hour");
  const todayKwh = today.reduce((a, b) => a + b.kwh, 0);
  const recent = getReadingsInRange(tenant.meterId, new Date(NOW.getTime() - 12 * 3600000), NOW).map((r) => ({
    label: new Date(r.timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    power: r.activePowerW,
  }));
  const latestPower = deye
    ? (deye.snapshot.consumptionW ?? 0)
    : recent.length
      ? recent[recent.length - 1].power
      : 0;

  // Seeded tenants share the site-wide solar fraction; a live tenant's split is
  // measured directly at their own inverter.
  const monthSplit = deye?.split.month;
  const deyeLoad = monthSplit ? monthSplit.solar + monthSplit.grid : 0;
  const fraction = monthSplit
    ? deyeLoad > 0
      ? monthSplit.solar / deyeLoad
      : 0
    : siteSolarFraction();
  const invoices = invoicesForTenant(tenant.id);
  const latestInvoice = invoices[0];
  const notes = notificationsForTenant(tenant.id).slice(0, 3);

  return (
    <div>
      <PageHeader title={`Hi, ${tenant.name.split(" ")[0]}`} description={`${tenant.unit} · meter ${meter.id}`} actions={<StatusBadge status={meter.status} />} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Running charges (this month)" value={<Money usd={running.total} />} sub={`${formatKwh(running.consumptionKwh)} so far`} icon={<Wallet size={18} />} accent="emerald" />
        <StatCard label="Today's usage" value={formatKwh(todayKwh)} icon={<Gauge size={18} />} accent="brand" />
        <StatCard label="Live power" value={formatPower(latestPower)} sub={meter.status === "stale" ? "Feed stale" : `Updated ${relativeTime(meter.lastReadingAt, NOW)}`} icon={<Zap size={18} />} accent="sky" />
        <StatCard label="Solar share" value={`~${Math.round(fraction * 100)}%`} sub="Of site load (30d)" icon={<Sun size={18} />} accent="brand" />
      </div>

      {feedDown && (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-800">
            We can&apos;t reach your inverter&apos;s cloud service right now, so the figures below
            aren&apos;t current. They&apos;ll update automatically once the connection returns.
          </p>
        </div>
      )}

      {arrears > 0 && (
        <div className="mt-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
          <p className="text-sm text-rose-700">
            You have an outstanding balance of <span className="font-semibold"><Money usd={arrears} /></span>.
          </p>
          <Link href="/tenant/invoices" className="text-sm font-medium text-rose-700 hover:underline">View invoices →</Link>
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="mb-3 font-semibold text-ink-900">Today by hour</h2>
          <ConsumptionBarChart data={today} />
        </div>
        <div className="card p-4">
          {deye ? (
            <>
              <h2 className="mb-3 font-semibold text-ink-900">Solar produced today</h2>
              <MetricBarChart data={deye.production.hour} color="#f59e0b" name="Production" />
            </>
          ) : (
            <>
              <h2 className="mb-3 font-semibold text-ink-900">Power draw (last 12h)</h2>
              <PowerLineChart data={recent} />
            </>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4">
          <h2 className="mb-2 font-semibold text-ink-900">Your tariff</h2>
          <p className="text-sm text-ink-600">{tariff.name}</p>
          {tariff.type === "flat" && <p className="mt-1 text-2xl font-semibold text-ink-900">{formatMoney(tariff.flatRate ?? 0, tariff.currency)}<span className="text-sm font-normal text-ink-500">/kWh</span></p>}
          {tariff.type !== "flat" && <p className="mt-1 text-sm text-ink-500">{tariff.description}</p>}
          <Link href="/tenant/tariff" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">Tariff details <ArrowRight size={14} /></Link>
        </div>

        <div className="card p-4">
          <h2 className="mb-2 font-semibold text-ink-900">Latest invoice</h2>
          {latestInvoice ? (
            <>
              <p className="text-sm text-ink-600">{latestInvoice.number}</p>
              <p className="mt-1 text-2xl font-semibold text-ink-900">{formatMoney(latestInvoice.total, latestInvoice.currency)}</p>
              <div className="mt-1"><StatusBadge status={latestInvoice.status} /></div>
              <Link href={`/tenant/invoices/${latestInvoice.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">View invoice <ArrowRight size={14} /></Link>
            </>
          ) : (
            <p className="text-sm text-ink-400">No invoices yet.</p>
          )}
          <p className="mt-2 text-xs text-ink-400">Due {latestInvoice ? formatDate(latestInvoice.dueDate) : "—"}</p>
        </div>

        <div className="card p-4">
          <h2 className="mb-2 font-semibold text-ink-900">Notifications</h2>
          {notes.length ? (
            <ul className="space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="text-sm">
                  <span className="font-medium text-ink-800">{n.title}</span>
                  <span className="block text-xs text-ink-500">{relativeTime(n.date, NOW)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-400">Nothing new.</p>
          )}
          <Link href="/tenant/notifications" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">All notifications <ArrowRight size={14} /></Link>
        </div>
      </div>

      <div className="mt-4 lg:hidden">
        <NotificationList items={notes} />
      </div>
    </div>
  );
}
