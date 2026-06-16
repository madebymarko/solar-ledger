import { PageHeader } from "@/components/PageHeader";
import { requireTenant } from "@/lib/session";
import { getTariff } from "@/data/tariffs";
import { formatMoney, formatDate } from "@/lib/format";

export default async function TenantTariff() {
  const { tenant } = await requireTenant();
  const t = getTariff(tenant.tariffId)!;

  return (
    <div>
      <PageHeader title="My tariff" description="The pricing currently applied to your unit." />

      <div className="card max-w-2xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
              {t.type === "flat" ? "Flat rate" : t.type === "tou" ? "Time-of-use" : "Stepped / block"}
            </span>
            <h2 className="mt-2 text-xl font-bold text-ink-900">{t.name}</h2>
          </div>
          <span className="text-xs text-ink-500">Effective {formatDate(t.effectiveFrom)}</span>
        </div>
        <p className="mt-2 text-sm text-ink-600">{t.description}</p>

        <div className="mt-5 divide-y divide-ink-100 rounded-lg border border-ink-200">
          {t.type === "flat" && (
            <Row label="Energy unit price" value={`${formatMoney(t.flatRate ?? 0, t.currency)} / kWh`} />
          )}
          {t.type === "tou" &&
            t.touBands?.map((b, i) => (
              <Row key={i} label={`${b.label} · ${String(b.startHour).padStart(2, "0")}:00–${String(b.endHour).padStart(2, "0")}:00`} value={`${formatMoney(b.rate, t.currency)} / kWh`} />
            ))}
          {t.type === "stepped" &&
            t.steppedBlocks?.map((b, i) => (
              <Row key={i} label={b.upToKwh === null ? "Above last block" : `First ${b.upToKwh} kWh / month`} value={`${formatMoney(b.rate, t.currency)} / kWh`} />
            ))}
          <Row label="Fixed monthly service charge" value={formatMoney(t.fixedMonthlyCharge, t.currency)} />
          <Row label="VAT" value={`${t.taxRatePct}%`} />
          <Row label="Currency" value={t.currency} />
        </div>

        <p className="mt-4 text-xs text-ink-400">
          Your bill = energy charges (consumption × applicable rate) + fixed monthly charge, plus VAT. Every charge is
          derived from your sub-meter readings for the billing period.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm">
      <span className="text-ink-600">{label}</span>
      <span className="font-medium text-ink-900">{value}</span>
    </div>
  );
}
