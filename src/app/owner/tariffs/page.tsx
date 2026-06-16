import { PageHeader } from "@/components/PageHeader";
import { tariffs } from "@/data/tariffs";
import { tenants } from "@/data/tenants";
import { TariffManager } from "./TariffManager";

export default function TariffsPage() {
  const assignments: Record<string, number> = {};
  for (const t of tenants) assignments[t.tariffId] = (assignments[t.tariffId] ?? 0) + 1;

  return (
    <div>
      <PageHeader
        title="Tariffs &amp; pricing"
        description="Flat, time-of-use and stepped tariffs. Changes apply prospectively; full history is retained so past bills stay reproducible."
      />
      <TariffManager tariffs={tariffs} assignments={assignments} />
    </div>
  );
}
