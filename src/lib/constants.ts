// Fixed reference "now" so the seeded demo data always lines up with the
// charts/today views regardless of the real wall-clock date.
export const NOW = new Date("2026-06-16T10:00:00.000Z");

// Days of history generated for every meter / the inverter feed.
export const HISTORY_DAYS = 90;

// Harare is UTC+2 (no DST). Used to bucket readings into local hours for
// ToU tariffs and the local-time presentation required by SRS §4.5.
export const TZ_OFFSET_HOURS = 2;

// Fixed display FX rate for the multi-currency toggle (prototype only).
export const USD_TO_ZWG = 13.45;

export const DEMO_PASSWORD = "demo1234";

export const SESSION_COOKIE = "sl_session";
