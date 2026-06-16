import { Tariff } from "@/lib/types";

// Full tariff history is retained so past bills stay reproducible (FR-PR-04).
export const tariffs: Tariff[] = [
  // --- superseded prior flat rate (history) ---
  {
    id: "tariff-flat-2025",
    name: "Standard Flat (2025)",
    type: "flat",
    currency: "USD",
    flatRate: 0.14,
    fixedMonthlyCharge: 3.0,
    taxRatePct: 14.5,
    effectiveFrom: "2025-06-01",
    supersededBy: "tariff-flat-2026",
    scope: "property",
    description: "Previous standard flat rate, retained for reproducible historical bills.",
  },
  // --- current flat ---
  {
    id: "tariff-flat-2026",
    name: "Standard Flat",
    type: "flat",
    currency: "USD",
    flatRate: 0.16,
    fixedMonthlyCharge: 3.0,
    taxRatePct: 14.5,
    effectiveFrom: "2026-01-01",
    scope: "property",
    description: "Single unit price for all energy, plus a fixed monthly service levy.",
  },
  // --- time-of-use ---
  {
    id: "tariff-tou-2026",
    name: "Time-of-Use (Peak/Off-Peak)",
    type: "tou",
    currency: "USD",
    touBands: [
      { label: "Off-peak", startHour: 0, endHour: 6, rate: 0.1 },
      { label: "Standard", startHour: 6, endHour: 17, rate: 0.16 },
      { label: "Peak", startHour: 17, endHour: 22, rate: 0.24 },
      { label: "Off-peak", startHour: 22, endHour: 24, rate: 0.1 },
    ],
    fixedMonthlyCharge: 3.5,
    taxRatePct: 14.5,
    effectiveFrom: "2026-01-01",
    scope: "tenant",
    description: "Cheaper energy overnight, premium during the evening peak (17:00–22:00).",
  },
  // --- stepped / block ---
  {
    id: "tariff-stepped-2026",
    name: "Stepped Block",
    type: "stepped",
    currency: "USD",
    steppedBlocks: [
      { upToKwh: 50, rate: 0.12 },
      { upToKwh: 200, rate: 0.16 },
      { upToKwh: null, rate: 0.22 },
    ],
    fixedMonthlyCharge: 2.5,
    taxRatePct: 14.5,
    effectiveFrom: "2026-01-01",
    scope: "tenant",
    description: "Lifeline first block, rising unit price as monthly consumption increases.",
  },
];

export function getTariff(id: string): Tariff | undefined {
  return tariffs.find((t) => t.id === id);
}

// Tariffs currently in force (not superseded).
export const activeTariffs = tariffs.filter((t) => !t.supersededBy);
