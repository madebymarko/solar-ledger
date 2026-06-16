import { PageHeader } from "@/components/PageHeader";
import { invoices } from "@/data/invoices";
import { tenants } from "@/data/tenants";
import { getTariff } from "@/data/tariffs";
import { runningChargesForTenant } from "@/lib/metrics";
import { BillingConsole, InvoiceRow, RunPreviewRow } from "./BillingConsole";

export default function BillingPage() {
  const tenantName = (id: string) => tenants.find((t) => t.id === id)?.name ?? id;
  const tenantUnit = (id: string) => tenants.find((t) => t.id === id)?.unit ?? "";

  const rows: InvoiceRow[] = invoices
    .map((i) => ({
      id: i.id,
      number: i.number,
      tenant: tenantName(i.tenantId),
      unit: tenantUnit(i.tenantId),
      period: `${new Date(i.periodStart).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`,
      total: i.total,
      amountPaid: i.amountPaid,
      currency: i.currency,
      status: i.status,
    }))
    .sort((a, b) => b.number.localeCompare(a.number));

  // Preview of the next (June 2026) on-demand billing run.
  const preview: RunPreviewRow[] = tenants
    .filter((t) => t.status === "active")
    .map((t) => {
      const rc = runningChargesForTenant(t.id);
      return {
        unit: t.unit,
        tenant: t.name,
        tariff: getTariff(t.tariffId)?.name ?? "",
        kwh: rc.consumptionKwh,
        total: rc.total,
      };
    });

  return (
    <div>
      <PageHeader title="Billing &amp; invoices" description="Run billing cycles, track invoice status and arrears, and record payments." />
      <BillingConsole rows={rows} preview={preview} />
    </div>
  );
}
