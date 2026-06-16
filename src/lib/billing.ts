import { Tariff, InvoiceLineItem } from "./types";
import { consumptionBetween, hourlyDeltas, bracketReadings } from "./aggregation";

export interface BillResult {
  consumptionKwh: number;
  openingReadingKwh: number;
  closingReadingKwh: number;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  tax: number;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// Pure, reproducible bill computation: every charge is derivable from stored
// readings + the tariff in force (NFR-RA-02).
export function computeBill(
  meterId: string,
  tariff: Tariff,
  from: Date,
  to: Date
): BillResult {
  const consumptionKwh = round2(consumptionBetween(meterId, from, to));
  const { opening, closing } = bracketReadings(meterId, from, to);
  const lineItems: InvoiceLineItem[] = [];

  if (tariff.type === "flat") {
    const rate = tariff.flatRate ?? 0;
    lineItems.push({
      label: "Energy consumption",
      quantity: consumptionKwh,
      unit: "kWh",
      rate,
      amount: round2(consumptionKwh * rate),
    });
  } else if (tariff.type === "tou" && tariff.touBands) {
    // Sum consumption into each ToU band by local hour.
    const bandTotals = new Map<string, { kwh: number; rate: number }>();
    for (const d of hourlyDeltas(meterId, from, to)) {
      const band = tariff.touBands.find(
        (b) => d.localHour >= b.startHour && d.localHour < b.endHour
      );
      if (!band) continue;
      const key = `${band.label}@${band.rate}`;
      const cur = bandTotals.get(key) ?? { kwh: 0, rate: band.rate };
      cur.kwh += d.kwh;
      bandTotals.set(key, cur);
    }
    for (const [key, { kwh, rate }] of bandTotals) {
      const label = key.split("@")[0];
      lineItems.push({
        label: `${label} energy`,
        quantity: round2(kwh),
        unit: "kWh",
        rate,
        amount: round2(kwh * rate),
      });
    }
  } else if (tariff.type === "stepped" && tariff.steppedBlocks) {
    let remaining = consumptionKwh;
    let lower = 0;
    for (const block of tariff.steppedBlocks) {
      if (remaining <= 0) break;
      const cap = block.upToKwh === null ? Infinity : block.upToKwh;
      const blockKwh = Math.min(remaining, cap - lower);
      if (blockKwh > 0) {
        const upper = block.upToKwh === null ? "+" : `${block.upToKwh}`;
        lineItems.push({
          label: `Block ${lower}–${upper} kWh`,
          quantity: round2(blockKwh),
          unit: "kWh",
          rate: block.rate,
          amount: round2(blockKwh * block.rate),
        });
        remaining -= blockKwh;
      }
      lower = cap;
    }
  }

  // Fixed monthly service levy (FR-BL-06).
  if (tariff.fixedMonthlyCharge > 0) {
    lineItems.push({
      label: "Fixed service charge",
      quantity: 1,
      unit: "month",
      rate: tariff.fixedMonthlyCharge,
      amount: round2(tariff.fixedMonthlyCharge),
    });
  }

  const subtotal = round2(lineItems.reduce((a, li) => a + li.amount, 0));
  const tax = round2(subtotal * (tariff.taxRatePct / 100));
  const total = round2(subtotal + tax);

  return {
    consumptionKwh,
    openingReadingKwh: opening?.energyImportKwh ?? 0,
    closingReadingKwh: closing?.energyImportKwh ?? 0,
    lineItems,
    subtotal,
    tax,
    total,
  };
}
