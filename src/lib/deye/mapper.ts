import "server-only";
import { TZ_OFFSET_HOURS } from "@/lib/constants";
import type { Point, UsageSeries } from "@/components/charts";
import type { DeyeStationDataItem, DeyeStationLatestResponse } from "./types";

// Transforms Deye Cloud responses into the { label, kwh } Point shape every
// Solar Ledger chart already consumes. Labels replicate the bucketKey formats
// in src/lib/aggregation.ts exactly, so live and seeded charts look identical.

const HOUR_MS = 3600000;
const DAY_MS = 86400000;
const TZ_MS = TZ_OFFSET_HOURS * HOUR_MS;

/** Shift a UTC instant into site-local time so getUTC* yields local parts. */
const toLocal = (d: Date) => new Date(d.getTime() + TZ_MS);

const num = (v: number | null | undefined): number => (typeof v === "number" && isFinite(v) ? v : 0);

// ---- label formatting (mirrors aggregation.ts) ----------------------------

const hourLabel = (d: Date) => `${String(toLocal(d).getUTCHours()).padStart(2, "0")}:00`;

const dayLabel = (d: Date) =>
  toLocal(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });

const weekLabel = (d: Date) => `wk ${dayLabel(d)}`;

const monthLabel = (d: Date) =>
  toLocal(d).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

/** Monday 00:00 local, as a UTC instant. */
function startOfWeek(d: Date): Date {
  const local = toLocal(d);
  const dow = (local.getUTCDay() + 6) % 7; // Monday = 0
  local.setUTCDate(local.getUTCDate() - dow);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - TZ_MS);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// ---- row date resolution --------------------------------------------------

/**
 * Recover the date a history row describes. Deye sets unused components to 0
 * rather than omitting them, and some accounts return no date fields at all —
 * in which case the caller falls back to positional mapping from the window
 * start, which is why this may return null.
 */
function rowDate(item: DeyeStationDataItem): Date | null {
  if (item.timeStamp != null) {
    const secs = Number(item.timeStamp);
    if (Number.isFinite(secs) && secs > 0) {
      // Tolerate epoch-ms as well as epoch-seconds.
      return new Date(secs > 1e11 ? secs : secs * 1000);
    }
  }
  const y = num(item.year);
  if (y > 0) {
    const m = Math.max(num(item.month), 1);
    const d = Math.max(num(item.day), 1);
    return new Date(Date.UTC(y, m - 1, d) - TZ_MS);
  }
  return null;
}

/** Attach a date to every row, filling gaps positionally at `stepMs` spacing. */
function datedRows(
  items: DeyeStationDataItem[],
  from: Date,
  stepMs: number,
): { at: Date; row: DeyeStationDataItem }[] {
  return items.map((row, i) => ({
    at: rowDate(row) ?? new Date(from.getTime() + i * stepMs),
    row,
  }));
}

// ---- metric extraction ----------------------------------------------------

export type MetricKey = "production" | "consumption" | "grid" | "battery";

/** Energy (kWh) for a metric from a `*Value` row. Grid = imported from grid. */
function energyOf(row: DeyeStationDataItem, metric: MetricKey): number {
  switch (metric) {
    case "production":
      return num(row.generationValue);
    case "consumption":
      return num(row.consumptionValue);
    case "grid":
      return num(row.purchaseValue);
    case "battery":
      return num(row.batterySOC);
  }
}

/** Instantaneous power (W) for a metric from a power-family row. */
function powerOf(row: DeyeStationDataItem, metric: MetricKey): number {
  switch (metric) {
    case "production":
      return num(row.generationPower);
    case "consumption":
      return num(row.consumptionPower);
    case "grid":
      return num(row.purchasePower);
    case "battery":
      return num(row.batterySOC);
  }
}

// ---- bucketing ------------------------------------------------------------

type Keyer = (d: Date) => { key: number; label: string };

const HOUR_KEYER: Keyer = (d) => {
  const key = Math.floor(d.getTime() / HOUR_MS) * HOUR_MS;
  return { key, label: hourLabel(new Date(key)) };
};

const DAY_KEYER: Keyer = (d) => {
  const local = toLocal(d);
  local.setUTCHours(0, 0, 0, 0);
  const key = local.getTime() - TZ_MS;
  return { key, label: dayLabel(new Date(key)) };
};

const WEEK_KEYER: Keyer = (d) => {
  const start = startOfWeek(d);
  return { key: start.getTime(), label: weekLabel(start) };
};

const MONTH_KEYER: Keyer = (d) => {
  const local = toLocal(d);
  const key = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - TZ_MS;
  return { key, label: monthLabel(new Date(key)) };
};

/**
 * Bucket dated values into Points. `mode` decides how values combine:
 * energy sums, battery SOC averages (summing a percentage is meaningless).
 */
function bucket(
  rows: { at: Date; value: number }[],
  keyer: Keyer,
  mode: "sum" | "avg",
): Point[] {
  const acc = new Map<number, { label: string; total: number; count: number }>();

  for (const { at, value } of rows) {
    const { key, label } = keyer(at);
    const entry = acc.get(key) ?? { label, total: 0, count: 0 };
    entry.total += value;
    entry.count += 1;
    acc.set(key, entry);
  }

  return [...acc.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, e]) => ({
      label: e.label,
      kwh: round2(mode === "avg" ? (e.count ? e.total / e.count : 0) : e.total),
    }));
}

// ---- public API -----------------------------------------------------------

export interface DeyeSeriesInput {
  /** Reference instant the windows are measured back from. */
  now: Date;
  /** Power-family rows covering the last ~24h (5-min frames). */
  frames: DeyeStationDataItem[];
  /** Daily energy rows, ~84 days. */
  daily: DeyeStationDataItem[];
  /** Monthly energy rows, ~12 months. */
  monthly: DeyeStationDataItem[];
  /** Timestamped power rows over the daily window — the only SOC history. */
  power: DeyeStationDataItem[];
  windowStart: { frames: Date; daily: Date; monthly: Date; power: Date };
}

/**
 * Deye publishes stale previous-day buckets for up to ~2h after local midnight,
 * so the newest daily row can be a duplicate of the one before it. Drop a
 * trailing row whose production and consumption both match its predecessor
 * within 2% — the same guard the Home Assistant integration carries.
 */
function dropStaleTail(rows: { at: Date; row: DeyeStationDataItem }[]) {
  if (rows.length < 2) return rows;
  const last = rows[rows.length - 1].row;
  const prev = rows[rows.length - 2].row;

  const close = (a: number, b: number) => b !== 0 && Math.abs(a - b) / Math.abs(b) < 0.02;

  if (
    close(num(last.generationValue), num(prev.generationValue)) &&
    close(num(last.consumptionValue), num(prev.consumptionValue))
  ) {
    return rows.slice(0, -1);
  }
  return rows;
}

/** Build the hour/day/week/month series for one metric. */
export function buildSeries(input: DeyeSeriesInput, metric: MetricKey): UsageSeries {
  const isBattery = metric === "battery";
  const mode = isBattery ? "avg" : "sum";

  // Hourly: 5-min power frames averaged per hour. For energy metrics, mean
  // power (W) over an hour IS that hour's kWh once divided by 1000.
  const frameRows = datedRows(input.frames, input.windowStart.frames, 5 * 60_000);
  const hourAgg = bucket(
    frameRows.map(({ at, row }) => ({ at, value: powerOf(row, metric) })),
    HOUR_KEYER,
    "avg",
  );
  // Labels are hour-of-day, so a window spanning more than 24h would repeat
  // them. A rolling 24h window straddles 25 partial buckets — keep the newest
  // 24 so the leading stub doesn't collide with the trailing one.
  const hourTrimmed = hourAgg.slice(-24);
  const hour = isBattery
    ? hourTrimmed
    : hourTrimmed.map((p) => ({ ...p, kwh: round2(p.kwh / 1000) }));

  // Daily / weekly: energy totals straight from the API. Battery has no daily
  // energy equivalent, so its SOC comes from the timestamped power series.
  const dailyRows = dropStaleTail(datedRows(input.daily, input.windowStart.daily, DAY_MS));
  const powerRows = datedRows(input.power, input.windowStart.power, 5 * 60_000);

  const dailySource = isBattery
    ? powerRows.map(({ at, row }) => ({ at, value: num(row.batterySOC) }))
    : dailyRows.map(({ at, row }) => ({ at, value: energyOf(row, metric) }));

  const day = bucket(dailySource, DAY_KEYER, mode);
  const week = bucket(dailySource, WEEK_KEYER, mode);

  // Monthly: energy from the month endpoint; SOC rolled up from power rows.
  const monthSource = isBattery
    ? dailySource
    : datedRows(input.monthly, input.windowStart.monthly, 30 * DAY_MS).map(({ at, row }) => ({
        at,
        value: energyOf(row, metric),
      }));

  const month = bucket(monthSource, MONTH_KEYER, mode);

  return { hour, day, week, month };
}

export interface DeyeSnapshot {
  // Null means "the inverter did not report this", which is NOT the same as
  // zero. Deye sends null rather than 0 for inactive flows, so these stay
  // nullable all the way to the UI, which renders them as "—".
  generationW: number | null;
  consumptionW: number | null;
  gridImportW: number | null;
  gridExportW: number | null;
  batterySOC: number | null;
  lastUpdate: Date | null;
}

const orNull = (v: number | null | undefined): number | null =>
  typeof v === "number" && isFinite(v) ? v : null;

export function toSnapshot(latest: DeyeStationLatestResponse): DeyeSnapshot {
  const ts = latest.lastUpdateTime == null ? NaN : Number(latest.lastUpdateTime);
  return {
    generationW: orNull(latest.generationPower),
    consumptionW: orNull(latest.consumptionPower),
    // gridPower is EXPORT, purchasePower is IMPORT. Both are commonly null.
    gridImportW: orNull(latest.purchasePower),
    gridExportW: orNull(latest.gridPower),
    batterySOC: orNull(latest.batterySOC),
    lastUpdate: Number.isFinite(ts) && ts > 0 ? new Date(ts > 1e11 ? ts : ts * 1000) : null,
  };
}

export interface Split {
  /** kWh of load met without buying from the grid (direct PV + battery). */
  solar: number;
  /** kWh bought from the grid. */
  grid: number;
}

export interface SplitSeries {
  hour: Split;
  day: Split;
  week: Split;
  month: Split;
}

/**
 * Solar is a residual: whatever was consumed but not purchased. That
 * deliberately counts battery discharge as solar, because the battery is
 * charged from the panels — attributing only direct PV would understate the
 * saving by more than half. Verified against Deye's own generationRatio /
 * consumptionDischargeRatio fields.
 *
 * The min() clamp guards meter rollovers where purchase can briefly exceed
 * consumption, which would otherwise yield a negative solar slice.
 */
function toSplit(consumption: number, purchased: number): Split {
  const grid = Math.min(Math.max(purchased, 0), Math.max(consumption, 0));
  return { solar: round2(Math.max(consumption - grid, 0)), grid: round2(grid) };
}

function splitFromEnergy(rows: { row: DeyeStationDataItem }[]): Split {
  let consumption = 0;
  let purchased = 0;
  for (const { row } of rows) {
    consumption += num(row.consumptionValue);
    purchased += num(row.purchaseValue);
  }
  return toSplit(consumption, purchased);
}

/**
 * Sub-daily split from the power series. Mean power over the window converts to
 * energy, but since we only render a ratio the window length cancels out.
 */
function splitFromPower(rows: { at: Date; row: DeyeStationDataItem }[], since: Date): Split {
  const win = rows.filter((r) => r.at.getTime() >= since.getTime());
  if (win.length === 0) return { solar: 0, grid: 0 };

  const mean = (pick: (r: DeyeStationDataItem) => number) =>
    win.reduce((total, r) => total + pick(r.row), 0) / win.length / 1000;

  return toSplit(mean((r) => num(r.consumptionPower)), mean((r) => num(r.purchasePower)));
}

/**
 * Solar-vs-grid split at four resolutions. Each grain covers the period its
 * label names: the last hour, the last day, the last 7 days, the last 30.
 */
export function solarVsGrid(input: DeyeSeriesInput): SplitSeries {
  const daily = dropStaleTail(datedRows(input.daily, input.windowStart.daily, DAY_MS));
  const frames = datedRows(input.frames, input.windowStart.frames, 5 * 60_000);

  return {
    hour: splitFromPower(frames, new Date(input.now.getTime() - HOUR_MS)),
    day: splitFromEnergy(daily.slice(-1)),
    week: splitFromEnergy(daily.slice(-7)),
    month: splitFromEnergy(daily.slice(-30)),
  };
}
