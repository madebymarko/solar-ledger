import { Reading, GenerationPoint } from "@/lib/types";
import { NOW, HISTORY_DAYS, TZ_OFFSET_HOURS } from "@/lib/constants";
import { mulberry32 } from "./rng";
import { subMeters } from "./meters";
import { property } from "./property";

const HOUR = 3600000;

// Local (Harare) hour for a UTC timestamp.
export function localHour(ts: Date): number {
  return (ts.getUTCHours() + TZ_OFFSET_HOURS) % 24;
}

// Relative consumption weight per local hour (morning + evening peaks).
const HOUR_WEIGHTS = [
  0.3, 0.25, 0.2, 0.2, 0.25, 0.4, // 00–05
  0.9, 1.1, 1.0, 0.6, 0.5, 0.5, // 06–11
  0.55, 0.5, 0.5, 0.55, 0.7, 1.3, // 12–17
  1.5, 1.4, 1.2, 1.0, 0.6, 0.4, // 18–23
];
const WEIGHT_SUM = HOUR_WEIGHTS.reduce((a, b) => a + b, 0);

interface Profile {
  dailyKwh: number;
  seed: number;
  startCumulative: number;
  resetAtDaysAgo?: number; // simulate a meter rollover/replacement
  stopAtDaysAgo?: number; // stale feed
  factor?: (daysAgo: number) => number; // optional usage scaling over time
}

const profiles: Record<string, Profile> = {
  "M-1001": { dailyKwh: 11, seed: 1001, startCumulative: 3120 },
  "M-1002": { dailyKwh: 14, seed: 1002, startCumulative: 4015 },
  "M-1003": { dailyKwh: 9, seed: 1003, startCumulative: 2740 },
  // Unit 2B: meter replaced ~40 days ago → cumulative resets to a low value.
  "M-1004": { dailyKwh: 16, seed: 1004, startCumulative: 5230, resetAtDaysAgo: 40 },
  "M-1005": { dailyKwh: 12, seed: 1005, startCumulative: 3580 },
  // Unit 3B: heavy user.
  "M-1006": { dailyKwh: 24, seed: 1006, startCumulative: 6890 },
  // Unit 4A: stale — stopped reporting ~3 days ago.
  "M-1007": { dailyKwh: 10, seed: 1007, startCumulative: 2980, stopAtDaysAgo: 3 },
  // Unit 4B: suspended tenant — minimal standby load.
  "M-1008": { dailyKwh: 1.4, seed: 1008, startCumulative: 410 },
};

function buildReadingsForMeter(meterId: string): Reading[] {
  const p = profiles[meterId];
  const rand = mulberry32(p.seed);
  const out: Reading[] = [];

  const start = new Date(NOW.getTime() - HISTORY_DAYS * 24 * HOUR);
  let cumulative = p.startCumulative;
  let resetDone = false;

  for (let t = start.getTime(); t <= NOW.getTime(); t += HOUR) {
    const ts = new Date(t);
    const daysAgo = (NOW.getTime() - t) / (24 * HOUR);

    if (p.stopAtDaysAgo !== undefined && daysAgo < p.stopAtDaysAgo) {
      break; // feed went stale
    }

    // Meter reset: cumulative drops to a fresh low total once.
    if (p.resetAtDaysAgo !== undefined && !resetDone && daysAgo <= p.resetAtDaysAgo) {
      cumulative = 12; // new meter, near-zero lifetime total
      resetDone = true;
    }

    const lh = localHour(ts);
    const weekday = ts.getUTCDay();
    const weekendBoost = weekday === 0 || weekday === 6 ? 1.15 : 1.0;
    const noise = 0.75 + rand() * 0.5;
    const hourlyKwh =
      (p.dailyKwh * (HOUR_WEIGHTS[lh] / WEIGHT_SUM)) * weekendBoost * noise;

    cumulative += hourlyKwh;
    const activePowerW = Math.round(hourlyKwh * 1000 * (0.85 + rand() * 0.4));
    const voltage = Math.round((228 + rand() * 8) * 10) / 10;

    out.push({
      meterId,
      timestamp: ts.toISOString(),
      energyImportKwh: Math.round(cumulative * 1000) / 1000,
      activePowerW,
      voltage,
    });
  }
  return out;
}

// Build once at module load (deterministic).
const readingsByMeter: Record<string, Reading[]> = {};
const siteLoadByHour = new Map<number, number>(); // hour epoch → kWh consumed across site

for (const m of subMeters) {
  // Meters with no seed profile are fed live (Deye Cloud) — nothing to generate.
  if (!profiles[m.id]) continue;
  const r = buildReadingsForMeter(m.id);
  readingsByMeter[m.id] = r;
  for (let i = 1; i < r.length; i++) {
    let delta = r[i].energyImportKwh - r[i - 1].energyImportKwh;
    if (delta < 0) delta = 0; // reset handled separately; never negative load
    const hourKey = new Date(r[i].timestamp).getTime();
    siteLoadByHour.set(hourKey, (siteLoadByHour.get(hourKey) ?? 0) + delta);
  }
}

export const readings: Reading[] = Object.values(readingsByMeter).flat();

export function getReadings(meterId: string): Reading[] {
  return readingsByMeter[meterId] ?? [];
}

export function getReadingsInRange(meterId: string, from: Date, to: Date): Reading[] {
  return getReadings(meterId).filter((r) => {
    const t = new Date(r.timestamp).getTime();
    return t >= from.getTime() && t <= to.getTime();
  });
}

// ---- Site solar generation feed (inverter) ----
function buildGeneration(): GenerationPoint[] {
  const rand = mulberry32(424242);
  const out: GenerationPoint[] = [];
  const start = new Date(NOW.getTime() - HISTORY_DAYS * 24 * HOUR);
  const peak = property.pvCapacityKwp * 0.78; // realistic peak well below nameplate
  let cumulative = 18450; // lifetime generation kWh

  for (let t = start.getTime(); t <= NOW.getTime(); t += HOUR) {
    const ts = new Date(t);
    const lh = localHour(ts) + new Date(ts).getUTCMinutes() / 60;
    // Bell curve centred on ~12:30 local, zero outside ~6–18.
    let gen = 0;
    if (lh > 5.5 && lh < 18.5) {
      const x = (lh - 12.3) / 3.1;
      gen = peak * Math.exp(-0.5 * x * x);
    }
    // Day-to-day weather variation.
    const cloud = 0.6 + rand() * 0.4;
    const genKw = Math.max(0, gen * cloud);
    cumulative += genKw; // 1-hour step → kWh

    const load = siteLoadByHour.get(t) ?? 0; // kWh this hour ≈ kW avg
    const net = genKw - load;
    const gridExportKw = net > 0 ? net : 0;
    const gridImportKw = net < 0 ? -net : 0;

    out.push({
      timestamp: ts.toISOString(),
      generationKw: Math.round(genKw * 100) / 100,
      generationKwhCumulative: Math.round(cumulative * 100) / 100,
      gridImportKw: Math.round(gridImportKw * 100) / 100,
      gridExportKw: Math.round(gridExportKw * 100) / 100,
    });
  }
  return out;
}

export const generation: GenerationPoint[] = buildGeneration();

export function getGenerationInRange(from: Date, to: Date): GenerationPoint[] {
  return generation.filter((g) => {
    const t = new Date(g.timestamp).getTime();
    return t >= from.getTime() && t <= to.getTime();
  });
}
