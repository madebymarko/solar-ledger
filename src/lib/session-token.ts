import { createHmac, timingSafeEqual } from "crypto";

// The cookie is `<userId>.<signature>`, so editing the id to become another
// user or role invalidates it. The demo runs with zero configuration, so there
// is a public fallback key: set SESSION_SECRET on any real deployment.
const DEMO_KEY = "solar-ledger-public-demo-key";

function signature(id: string): string {
  return createHmac("sha256", process.env.SESSION_SECRET || DEMO_KEY).update(id).digest("base64url");
}

export function signSession(id: string): string {
  return `${id}.${signature(id)}`;
}

/** The user id from a cookie value, or null if it is missing or was altered. */
export function readSession(value: string | undefined): string | null {
  const dot = value?.lastIndexOf(".") ?? -1;
  if (!value || dot < 1) return null;
  const id = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(signature(id));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
