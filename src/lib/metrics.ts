import { NOW } from "./constants";
import { tenants } from "@/data/tenants";
import { getTariff } from "@/data/tariffs";
import { invoices, payments, arrearsForTenant } from "@/data/invoices";
import { computeBill } from "./billing";
import { consumptionBetween } from "./aggregation";
import { getGenerationInRange } from "@/data/readings";
import { getMeter } from "@/data/meters";
import { Tenant } from "./types";

// Current calendar month (local) up to NOW.
export function monthToDateRange(): { from: Date; to: Date } {
  const local = new Date(NOW.getTime() + 2 * 3600000);
  const from = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - 2 * 3600000);
  return { from, to: NOW };
}

export function todayRange(): { from: Date; to: Date } {
  const local = new Date(NOW.getTime() + 2 * 3600000);
  const from = new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - 2 * 3600000
  );
  return { from, to: NOW };
}

export interface RunningCharge {
  consumptionKwh: number;
  total: number;
  currency: "USD" | "ZWG";
}

// Month-to-date running charges before the invoice is issued (FR-TN-03).
export function runningChargesForTenant(tenantId: string): RunningCharge {
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const tariff = getTariff(tenant.tariffId)!;
  const { from, to } = monthToDateRange();
  const bill = computeBill(tenant.meterId, tariff, from, to);
  return { consumptionKwh: bill.consumptionKwh, total: bill.total, currency: tariff.currency };
}

export interface TenantSummary {
  tenant: Tenant;
  mtdKwh: number;
  mtdCharge: number;
  arrears: number;
  lastReadingAt: string;
  meterStatus: string;
}

export function tenantSummaries(): TenantSummary[] {
  const { from, to } = monthToDateRange();
  return tenants.map((tenant) => {
    const tariff = getTariff(tenant.tariffId)!;
    const bill = computeBill(tenant.meterId, tariff, from, to);
    const meter = getMeter(tenant.meterId);
    return {
      tenant,
      mtdKwh: bill.consumptionKwh,
      mtdCharge: bill.total,
      arrears: arrearsForTenant(tenant.id),
      lastReadingAt: meter?.lastReadingAt ?? "",
      meterStatus: meter?.status ?? "unknown",
    };
  });
}

export interface OwnerTotals {
  revenueCollected: number;
  invoicedTotal: number;
  outstanding: number;
  mtdConsumptionKwh: number;
  generation30dKwh: number;
  generationTodayKwh: number;
  gridImport30dKwh: number;
  gridExport30dKwh: number;
  tenantsActive: number;
  tenantsTotal: number;
}

export function ownerTotals(): OwnerTotals {
  const { from, to } = monthToDateRange();
  const mtdConsumptionKwh = tenants.reduce(
    (a, t) => a + consumptionBetween(t.meterId, from, to),
    0
  );
  const revenueCollected = payments.reduce((a, p) => a + p.amount, 0);
  const invoicedTotal = invoices.reduce((a, i) => a + i.total, 0);
  const outstanding = tenants.reduce((a, t) => a + arrearsForTenant(t.id), 0);

  const gen30 = getGenerationInRange(new Date(NOW.getTime() - 30 * 86400000), NOW);
  const generation30dKwh = gen30.reduce((a, g) => a + g.generationKw, 0);
  const gridImport30dKwh = gen30.reduce((a, g) => a + g.gridImportKw, 0);
  const gridExport30dKwh = gen30.reduce((a, g) => a + g.gridExportKw, 0);

  const genToday = getGenerationInRange(todayRange().from, NOW);
  const generationTodayKwh = genToday.reduce((a, g) => a + g.generationKw, 0);

  return {
    revenueCollected: round2(revenueCollected),
    invoicedTotal: round2(invoicedTotal),
    outstanding: round2(outstanding),
    mtdConsumptionKwh: round2(mtdConsumptionKwh),
    generation30dKwh: round2(generation30dKwh),
    generationTodayKwh: round2(generationTodayKwh),
    gridImport30dKwh: round2(gridImport30dKwh),
    gridExport30dKwh: round2(gridExport30dKwh),
    tenantsActive: tenants.filter((t) => t.status === "active").length,
    tenantsTotal: tenants.length,
  };
}

// Approximate share of site load met by solar over the last 30 days.
// On-site solar used ≈ generation − grid export; divided by total load.
export function siteSolarFraction(): number {
  const from = new Date(NOW.getTime() - 30 * 86400000);
  const gen = getGenerationInRange(from, NOW);
  const selfConsumed = Math.max(
    0,
    gen.reduce((a, g) => a + g.generationKw - g.gridExportKw, 0)
  );
  const load = tenants.reduce((a, t) => a + consumptionBetween(t.meterId, from, NOW), 0);
  return load > 0 ? Math.min(1, selfConsumed / load) : 0;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
