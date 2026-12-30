import { describe, expect, test } from "vitest";
import { computeBill } from "@/lib/billing";
import { consumptionBetween } from "@/lib/aggregation";
import { getTariff } from "@/data/tariffs";
import { meters } from "@/data/meters";
import { NOW } from "@/lib/constants";
import type { Tariff } from "@/lib/types";

const from = new Date(NOW.getTime() - 30 * 86400000);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("computeBill", () => {
  test("flat tariff: energy + standing charge + tax", () => {
    const tariff = getTariff("tariff-flat-2026")!;
    const bill = computeBill("M-1001", tariff, from, NOW);
    expect(bill.consumptionKwh).toBeGreaterThan(0);
    expect(bill.subtotal).toBeCloseTo(bill.consumptionKwh * tariff.flatRate! + tariff.fixedMonthlyCharge, 1);
    expect(bill.total).toBeCloseTo(bill.subtotal * (1 + tariff.taxRatePct / 100), 1);
  });

  test("stepped tariff: blocks add up to total consumption and never exceed their size", () => {
    const tariff: Tariff = {
      ...getTariff("tariff-stepped-2026")!,
      steppedBlocks: [
        { upToKwh: 10, rate: 0.1 },
        { upToKwh: 30, rate: 0.2 },
        { upToKwh: null, rate: 0.3 },
      ],
    };
    const bill = computeBill("M-1006", tariff, from, NOW);
    const blocks = bill.lineItems.filter((l) => l.unit === "kWh");
    expect(blocks.slice(0, 2).map((b) => b.quantity)).toEqual([10, 20]);
    expect(sum(blocks.map((b) => b.quantity))).toBeCloseTo(bill.consumptionKwh, 1);
  });

  test("time-of-use tariff: bands cover all consumption", () => {
    const bill = computeBill("M-1002", getTariff("tariff-tou-2026")!, from, NOW);
    const bands = bill.lineItems.filter((l) => l.unit === "kWh");
    expect(bands.length).toBeGreaterThan(1);
    expect(sum(bands.map((b) => b.quantity))).toBeCloseTo(bill.consumptionKwh, 0);
  });
});

test("no meter ever reports negative consumption, including the one that was reset", () => {
  for (const meter of meters) {
    expect(consumptionBetween(meter.id, new Date(0), NOW)).toBeGreaterThanOrEqual(0);
  }
});
