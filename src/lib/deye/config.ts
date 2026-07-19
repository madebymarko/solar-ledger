import "server-only";

// Deye Cloud configuration, read from the environment. Everything here is
// server-only: the credentials must never reach the browser bundle, which is
// why none of these are NEXT_PUBLIC_ and why this module imports "server-only".

const REGION_HOSTS = {
  eu: "https://eu1-developer.deyecloud.com",
  us: "https://us1-developer.deyecloud.com",
  india: "https://india-developer.deyecloud.com",
} as const;

export type DeyeRegion = keyof typeof REGION_HOSTS;

function region(): DeyeRegion {
  const r = (process.env.DEYE_REGION ?? "eu").toLowerCase();
  return r in REGION_HOSTS ? (r as DeyeRegion) : "eu";
}

export interface DeyeConfig {
  appId: string;
  appSecret: string;
  email: string;
  password: string;
  baseUrl: string;
  stationId?: number;
  companyId?: number;
  meterId: string;
}

/**
 * Returns the config, or null when the integration is not set up. Callers treat
 * null as "fall back to seed data" — the app must stay fully functional without
 * credentials so demo and preview deploys keep working.
 */
export function deyeConfig(): DeyeConfig | null {
  const appId = process.env.DEYE_APP_ID;
  const appSecret = process.env.DEYE_APP_SECRET;
  const email = process.env.DEYE_EMAIL;
  const password = process.env.DEYE_PASSWORD;

  if (!appId || !appSecret || !email || !password) return null;

  const stationId = Number(process.env.DEYE_STATION_ID);
  const companyId = Number(process.env.DEYE_COMPANY_ID);

  return {
    appId,
    appSecret,
    email,
    password,
    baseUrl: `${REGION_HOSTS[region()]}/v1.0`,
    stationId: Number.isFinite(stationId) && stationId > 0 ? stationId : undefined,
    companyId: Number.isFinite(companyId) && companyId > 0 ? companyId : undefined,
    meterId: process.env.DEYE_METER_ID ?? "M-1009",
  };
}

/** The meter backed by the live Deye feed, regardless of whether creds exist. */
export const DEYE_METER_ID = process.env.DEYE_METER_ID ?? "M-1009";

export function isDeyeMeter(meterId: string): boolean {
  return meterId === DEYE_METER_ID;
}
