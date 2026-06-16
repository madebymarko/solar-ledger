import { PageHeader } from "@/components/PageHeader";
import { tenants } from "@/data/tenants";
import { activeTariffs } from "@/data/tariffs";
import { subMeters } from "@/data/meters";
import { arrearsForTenant } from "@/data/invoices";
import { TenantsManager, TenantRow } from "./TenantsManager";

export default function TenantsPage() {
  const rows: TenantRow[] = tenants.map((t) => ({
    ...t,
    arrears: arrearsForTenant(t.id),
  }));
  const tariffOptions = activeTariffs.map((t) => ({ id: t.id, name: t.name }));
  const meterOptions = subMeters.map((m) => ({ id: m.id, label: `${m.id} · ${m.unit}` }));

  return (
    <div>
      <PageHeader title="Tenants" description="Create, edit, suspend and assign tenants to meters and tariffs." />
      <TenantsManager initial={rows} tariffs={tariffOptions} meters={meterOptions} />
    </div>
  );
}
