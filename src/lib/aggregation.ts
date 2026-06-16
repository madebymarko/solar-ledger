import { Reading } from "./types";
import { getReadings, getReadingsInRange, localHour, getGenerationInRange } from "@/data/readings";
import { TZ_OFFSET_HOURS, NOW } from "./constants";

export type Granularity = "hour" | "day" | "week" | "month";

export interface Bucket {
  key: string;
  label: string;
  start: string; // ISO
  kwh: number;
}

export interface HourlyDelta {
  timestamp: string;
  localHour: number;
  kwh: number;
}

// Per-hour positive consumption. Negative steps (meter reset/rollover) are
// dropped so consumption is never negative — the reset is treated as an
// auditable adjustment elsewhere (SRS §4.3, FR-DP-02).
export function hourlyDeltas(meterId: string, from: Date, to: Date): HourlyDelta[] {
  const readings = getReadings(meterId);
  const out: HourlyDelta[] = [];
  for (let i = 1; i < readings.length; i++) {
    const t = new Date(readings[i].timestamp);
    if (t < from || t > to) continue;
    let kwh = readings[i].energyImportKwh - readings[i - 1].energyImportKwh;
    if (kwh < 0) kwh = 0;
    out.push({ timestamp: readings[i].timestamp, localHour: localHour(t), kwh });
  }
  return out;
}

// Total consumption over a period = sum of positive hourly deltas.
export function consumptionBetween(meterId: string, from: Date, to: Date): number {
  return hourlyDeltas(meterId, from, to).reduce((a, d) => a + d.kwh, 0);
}

// Opening / closing cumulative reads bracketing a period (for invoice display).
export function bracketReadings(
  meterId: string,
  from: Date,
  to: Date
): { opening?: Reading; closing?: Reading } {
  const inRange = getReadingsInRange(meterId, from, to);
  return { opening: inRange[0], closing: inRange[inRange.length - 1] };
}

function localDate(ts: Date): Date {
  return new Date(ts.getTime() + TZ_OFFSET_HOURS * 3600000);
}

function bucketKey(ts: Date, g: Granularity): { key: string; label: string; start: Date } {
  const l = localDate(ts);
  const y = l.getUTCFullYear();
  const m = l.getUTCMonth();
  const d = l.getUTCDate();
  switch (g) {
    case "hour": {
      const h = l.getUTCHours();
      return {
        key: `${y}-${m}-${d}-${h}`,
        label: `${String(h).padStart(2, "0")}:00`,
        start: ts,
      };
    }
    case "day": {
      const start = new Date(Date.UTC(y, m, d) - TZ_OFFSET_HOURS * 3600000);
      return {
        key: `${y}-${m}-${d}`,
        label: start.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        start,
      };
    }
    case "week": {
      const day = l.getUTCDay(); // 0 Sun
      const diff = (day + 6) % 7; // days since Monday
      const monday = new Date(Date.UTC(y, m, d - diff) - TZ_OFFSET_HOURS * 3600000);
      return {
        key: monday.toISOString().slice(0, 10),
        label: `wk ${monday.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`,
        start: monday,
      };
    }
    case "month": {
      const start = new Date(Date.UTC(y, m, 1) - TZ_OFFSET_HOURS * 3600000);
      return {
        key: `${y}-${m}`,
        label: start.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }),
        start,
      };
    }
  }
}

export function bucketConsumption(
  meterId: string,
  from: Date,
  to: Date,
  g: Granularity
): Bucket[] {
  const deltas = hourlyDeltas(meterId, from, to);
  const map = new Map<string, Bucket>();
  for (const d of deltas) {
    const { key, label, start } = bucketKey(new Date(d.timestamp), g);
    const existing = map.get(key);
    if (existing) existing.kwh += d.kwh;
    else map.set(key, { key, label, start: start.toISOString(), kwh: d.kwh });
  }
  return Array.from(map.values())
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((b) => ({ ...b, kwh: Math.round(b.kwh * 100) / 100 }));
}

// Standard multi-resolution usage series for the charts (hour/day/week/month).
export function usageSeriesFor(meterId: string) {
  const day = 86400000;
  return {
    hour: bucketConsumption(meterId, new Date(NOW.getTime() - 24 * 3600000), NOW, "hour"),
    day: bucketConsumption(meterId, new Date(NOW.getTime() - 30 * day), NOW, "day"),
    week: bucketConsumption(meterId, new Date(NOW.getTime() - 84 * day), NOW, "week"),
    month: bucketConsumption(meterId, new Date(NOW.getTime() - 180 * day), NOW, "month"),
  };
}

// Site-level generation bucketed (kWh) for the solar view.
export function bucketGeneration(from: Date, to: Date, g: Granularity): Bucket[] {
  const points = getGenerationInRange(from, to);
  const map = new Map<string, Bucket>();
  for (const p of points) {
    const { key, label, start } = bucketKey(new Date(p.timestamp), g);
    const existing = map.get(key);
    // generationKw over a 1-hour step ≈ kWh
    if (existing) existing.kwh += p.generationKw;
    else map.set(key, { key, label, start: start.toISOString(), kwh: p.generationKw });
  }
  return Array.from(map.values())
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((b) => ({ ...b, kwh: Math.round(b.kwh * 100) / 100 }));
}
