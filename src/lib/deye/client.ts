import "server-only";
import { createHash } from "crypto";
import { deyeConfig, type DeyeConfig } from "./config";
import {
  GRANULARITY,
  type DeyeEnvelope,
  type DeyeStation,
  type DeyeStationDataItem,
  type DeyeStationHistoryResponse,
  type DeyeStationLatestResponse,
  type DeyeStationListResponse,
  type DeyeTokenResponse,
  type Granularity,
} from "./types";

const SUCCESS_CODE = "1000000";

/** Deye Cloud returns HTTP 200 even for failures — always branch on `success`. */
export class DeyeApiError extends Error {
  constructor(
    readonly path: string,
    readonly code: string,
    msg: string,
  ) {
    super(`Deye ${path} failed (${code}): ${msg}`);
    this.name = "DeyeApiError";
  }
}

// ---------------------------------------------------------------------------
// Token handling
// ---------------------------------------------------------------------------

interface CachedToken {
  accessToken: string;
  expiresAt: number; // epoch ms
}

// Module-level cache. Tokens live ~60 days, so minting one per cold start is
// cheap; this just avoids re-minting on every request within a warm instance.
let tokenCache: CachedToken | null = null;
let inFlight: Promise<string> | null = null;

function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

async function mintToken(cfg: DeyeConfig): Promise<string> {
  // appId goes in the query string; appSecret goes in the body. Not a typo.
  const url = `${cfg.baseUrl}/account/token?appId=${encodeURIComponent(cfg.appId)}`;

  const body: Record<string, unknown> = {
    appSecret: cfg.appSecret,
    email: cfg.email,
    // The API expects a lowercase SHA-256 hex digest. The plaintext password
    // never leaves this process.
    password: sha256Hex(cfg.password),
  };
  // Omitting companyId yields a personal token; including it yields a business
  // token. Business accounts get stationList: null without it.
  if (cfg.companyId !== undefined) body.companyId = cfg.companyId;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const json = (await res.json()) as DeyeTokenResponse;
  if (!json.success || !json.accessToken) {
    throw new DeyeApiError("/account/token", json.code ?? String(res.status), json.msg ?? "no token");
  }

  // expiresIn is a STRING of seconds. Refresh a day early rather than the
  // 25-minute interval some community clients hardcode — the API tells us the
  // real lifetime (~60 days), so use it.
  const ttlSeconds = Number(json.expiresIn);
  const ttlMs = Number.isFinite(ttlSeconds) && ttlSeconds > 0 ? ttlSeconds * 1000 : 3600_000;
  tokenCache = {
    accessToken: json.accessToken,
    expiresAt: Date.now() + Math.max(ttlMs - 86_400_000, ttlMs / 2),
  };
  return json.accessToken;
}

async function getToken(cfg: DeyeConfig): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now()) return tokenCache.accessToken;
  // Collapse concurrent cold-start requests onto a single mint.
  if (!inFlight) {
    inFlight = mintToken(cfg).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

// ---------------------------------------------------------------------------
// Request plumbing
// ---------------------------------------------------------------------------

/** Seconds a response stays fresh. Deye's own data lags ~5 min. */
const CACHE_SECONDS = 300;

// Next.js's Data Cache only covers GET requests, and every Deye endpoint is
// POST — so `next: { revalidate }` on these calls would be silently ignored and
// every render would hit the API afresh. Deye's rate limits are undocumented,
// so we cache in-process instead. Bounded to keep a long-lived server from
// growing without limit.
const MAX_CACHE_ENTRIES = 64;
const responseCache = new Map<string, { at: number; value: unknown }>();

function cacheGet<T>(key: string, ttlMs: number): T | undefined {
  const hit = responseCache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > ttlMs) {
    responseCache.delete(key);
    return undefined;
  }
  // Refresh insertion order so this stays the most-recently-used entry.
  responseCache.delete(key);
  responseCache.set(key, hit);
  return hit.value as T;
}

function cacheSet(key: string, value: unknown): void {
  responseCache.set(key, { at: Date.now(), value });
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest === undefined) break;
    responseCache.delete(oldest);
  }
}

async function post<T extends DeyeEnvelope>(
  cfg: DeyeConfig,
  path: string,
  body: unknown,
  ttlSeconds = CACHE_SECONDS,
): Promise<T> {
  const cacheKey = `${path}:${JSON.stringify(body)}`;
  const cached = cacheGet<T>(cacheKey, ttlSeconds * 1000);
  if (cached) return cached;

  const send = async (token: string) =>
    fetch(`${cfg.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

  let res = await send(await getToken(cfg));
  let json = (await res.json()) as T;

  // 2101017 / 2101019 = token missing or invalid. Mint a fresh one and retry
  // once; a token can be revoked server-side before its stated expiry.
  if (!json.success && (json.code === "2101017" || json.code === "2101019")) {
    tokenCache = null;
    res = await send(await getToken(cfg));
    json = (await res.json()) as T;
  }

  if (!json.success) {
    throw new DeyeApiError(path, json.code ?? String(res.status), json.msg ?? "unknown error");
  }
  cacheSet(cacheKey, json);
  return json;
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

export async function listStations(cfg: DeyeConfig): Promise<DeyeStation[]> {
  const json = await post<DeyeStationListResponse>(cfg, "/station/list", { page: 1, size: 50 }, 3600);
  return json.stationList ?? [];
}

/**
 * The station to read from: DEYE_STATION_ID if set, else the first station on
 * the account.
 */
export async function resolveStationId(cfg: DeyeConfig): Promise<number> {
  if (cfg.stationId !== undefined) return cfg.stationId;

  const stations = await listStations(cfg);
  if (stations.length === 0) {
    throw new DeyeApiError(
      "/station/list",
      "no-stations",
      "account has no stations (business accounts must set DEYE_COMPANY_ID)",
    );
  }
  if (stations.length > 1) {
    console.warn(
      `[deye] ${stations.length} stations on this account; using "${stations[0].name}" (id ${stations[0].id}). ` +
        `Set DEYE_STATION_ID to pin a specific one.`,
    );
  }
  return stations[0].id;
}

/** Real-time snapshot: generation, load, grid flow, battery SOC. */
export async function stationLatest(
  cfg: DeyeConfig,
  stationId: number,
): Promise<DeyeStationLatestResponse> {
  // Realtime — cache only briefly.
  return post<DeyeStationLatestResponse>(cfg, "/station/latest", { stationId }, 60);
}

const ymd = (d: Date) => d.toISOString().slice(0, 10); // yyyy-MM-dd
const ym = (d: Date) => d.toISOString().slice(0, 7); // yyyy-MM

/**
 * Daily energy buckets. `endAt` is EXCLUSIVE, so pass the day after the last
 * one you want. Deye caps this at 31 days per call, so longer windows are
 * fetched in chunks and concatenated.
 */
export async function stationHistoryDaily(
  cfg: DeyeConfig,
  stationId: number,
  from: Date,
  to: Date,
): Promise<DeyeStationDataItem[]> {
  const out: DeyeStationDataItem[] = [];
  // The API caps this window at 31 days and counts the bound inclusively, so a
  // 31-day span is rejected with 2101012. 30 keeps us safely inside.
  const MAX_DAYS = 30;
  const cursor = new Date(from);

  while (cursor < to) {
    const chunkEnd = new Date(Math.min(cursor.getTime() + MAX_DAYS * 86400000, to.getTime()));
    const json = await post<DeyeStationHistoryResponse>(cfg, "/station/history", {
      stationId,
      granularity: GRANULARITY.DAY,
      startAt: ymd(cursor),
      endAt: ymd(chunkEnd), // exclusive
    });
    out.push(...(json.stationDataItems ?? []));
    cursor.setTime(chunkEnd.getTime());
  }
  return out;
}

/** Monthly energy buckets — max 12 months per call. */
export async function stationHistoryMonthly(
  cfg: DeyeConfig,
  stationId: number,
  from: Date,
  to: Date,
): Promise<DeyeStationDataItem[]> {
  const json = await post<DeyeStationHistoryResponse>(cfg, "/station/history", {
    stationId,
    granularity: GRANULARITY.MONTH,
    startAt: ym(from),
    endAt: ym(to),
  });
  return json.stationDataItems ?? [];
}

/**
 * Timestamped power series. This is the only source of historical battery SOC —
 * the `*Value` energy endpoints return `batterySOC: null`. Range is capped at
 * 12 months by the API.
 */
export async function stationHistoryPower(
  cfg: DeyeConfig,
  stationId: number,
  from: Date,
  to: Date,
): Promise<DeyeStationDataItem[]> {
  const json = await post<DeyeStationHistoryResponse>(cfg, "/station/history/power", {
    stationId,
    startTimestamp: Math.floor(from.getTime() / 1000),
    endTimestamp: Math.floor(to.getTime() / 1000),
  });
  return json.stationDataItems ?? [];
}

/**
 * Intraday ~5-minute frames for a single day (power fields only).
 *
 * `endAt` is REQUIRED here despite the docs describing granularity=1 as
 * startAt-only — omitting it returns 2101006 "invalid param". `stationId` must
 * also be a number; the string form is rejected. Both verified against the live
 * API. Prefer stationHistoryPower() for a rolling window: this endpoint is
 * anchored to calendar days, so early in the morning it returns very few rows.
 */
export async function stationHistoryFrames(
  cfg: DeyeConfig,
  stationId: number,
  day: Date,
): Promise<DeyeStationDataItem[]> {
  const json = await post<DeyeStationHistoryResponse>(
    cfg,
    "/station/history",
    { stationId, granularity: GRANULARITY.FRAME, startAt: ymd(day), endAt: ymd(day) },
    60,
  );
  return json.stationDataItems ?? [];
}

export { deyeConfig, SUCCESS_CODE };
export type { DeyeConfig, Granularity };
