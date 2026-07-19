import "server-only";
import type { UsageSeries } from "@/components/charts";
import { deyeConfig } from "./config";
import {
  resolveStationId,
  stationHistoryDaily,
  stationHistoryMonthly,
  stationHistoryPower,
  stationLatest,
} from "./client";
import {
  buildSeries,
  solarVsGrid,
  toSnapshot,
  type DeyeSeriesInput,
  type DeyeSnapshot,
  type SplitSeries,
} from "./mapper";

export { DEYE_METER_ID, isDeyeMeter } from "./config";
export type { DeyeSnapshot, Split, SplitSeries } from "./mapper";

const DAY_MS = 86400000;

// How far back each series reaches. Deliberately mirrors the seeded windows in
// usageSeriesFor() so live and seeded tenants show comparable ranges.
const FRAME_DAYS = 1; // hourly detail
const DAILY_DAYS = 84; // daily + weekly buckets
const MONTHLY_MONTHS = 12;
// Battery SOC history is only available from the power endpoint, which is far
// heavier per-row than the energy endpoints (~288 rows/day). Capped at 30 days:
// enough for hourly/daily/weekly SOC, so monthly SOC shows only recent months.
const POWER_DAYS = 30;

export interface DeyeMetrics {
  stationId: number;
  snapshot: DeyeSnapshot;
  production: UsageSeries;
  consumption: UsageSeries;
  grid: UsageSeries;
  battery: UsageSeries;
  /** Solar-vs-grid split at hourly / daily / weekly / monthly resolution. */
  split: SplitSeries;
}

/**
 * Fetch and map everything the tenant charts need.
 *
 * Returns null when the integration is unconfigured or the API call fails —
 * callers render a "feed unavailable" state rather than crashing the page. The
 * failure is logged server-side with the Deye error code.
 */
export async function loadDeyeMetrics(): Promise<DeyeMetrics | null> {
  const cfg = deyeConfig();
  if (!cfg) return null;

  try {
    const stationId = await resolveStationId(cfg);
    const now = new Date();

    // Step calendar months rather than subtracting 30-day blocks: 12 * 30 days
    // can straddle 13 calendar months, which exceeds the endpoint's 12-month cap.
    const monthlyStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHLY_MONTHS - 1), 1),
    );

    const windowStart = {
      frames: new Date(now.getTime() - FRAME_DAYS * DAY_MS),
      daily: new Date(now.getTime() - DAILY_DAYS * DAY_MS),
      monthly: monthlyStart,
      power: new Date(now.getTime() - POWER_DAYS * DAY_MS),
    };

    // granularity=2 excludes endAt, so ask for tomorrow to include today.
    const dailyEnd = new Date(now.getTime() + DAY_MS);

    // The hourly series uses the power endpoint rather than granularity=1
    // frames: frames are anchored to calendar days, so at 08:00 they'd yield
    // eight bars. This gives a true rolling 24h at the same 5-minute cadence.
    const [latest, frames, daily, monthly, power] = await Promise.all([
      stationLatest(cfg, stationId),
      stationHistoryPower(cfg, stationId, windowStart.frames, now),
      stationHistoryDaily(cfg, stationId, windowStart.daily, dailyEnd),
      stationHistoryMonthly(cfg, stationId, windowStart.monthly, now),
      stationHistoryPower(cfg, stationId, windowStart.power, now),
    ]);

    const input: DeyeSeriesInput = { now, frames, daily, monthly, power, windowStart };

    return {
      stationId,
      snapshot: toSnapshot(latest),
      production: buildSeries(input, "production"),
      consumption: buildSeries(input, "consumption"),
      grid: buildSeries(input, "grid"),
      battery: buildSeries(input, "battery"),
      split: solarVsGrid(input),
    };
  } catch (err) {
    console.error("[deye] failed to load metrics:", err);
    return null;
  }
}
