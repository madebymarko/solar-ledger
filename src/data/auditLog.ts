import { AuditEvent } from "@/lib/types";
import { NOW } from "@/lib/constants";

const ago = (mins: number) => new Date(NOW.getTime() - mins * 60000).toISOString();

// Immutable audit trail of tariff changes, billing runs and admin actions
// (FR-NT-03, NFR-SE-02).
export const auditLog: AuditEvent[] = [
  { id: "a-1", date: ago(15), actor: "Patience Mutasa (owner)", action: "Viewed tenant detail", detail: "Opened Unit 3B (Nyasha Marufu)", category: "tenant" },
  { id: "a-2", date: ago(60 * 6), actor: "System", action: "Feed fault detected", detail: "Meter M-1007 stale > 72h; owner & operator notified", category: "ingestion" },
  { id: "a-3", date: ago(60 * 24 * 15), actor: "System", action: "Billing run completed", detail: "May 2026 cycle — 8 invoices generated, total $146.80", category: "billing" },
  { id: "a-4", date: ago(60 * 24 * 15 + 30), actor: "Patience Mutasa (owner)", action: "Billing run started", detail: "On-demand run for cycle May 2026", category: "billing" },
  { id: "a-5", date: ago(60 * 24 * 14), actor: "Patience Mutasa (owner)", action: "Payment recorded", detail: "$13.41 against INV-2026-0003 (Unit 1A) via EcoCash", category: "billing" },
  { id: "a-6", date: ago(60 * 24 * 20), actor: "Patience Mutasa (owner)", action: "Tenant suspended", detail: "Unit 4B (Anesu Phiri) set to suspended", category: "tenant" },
  { id: "a-7", date: ago(60 * 24 * 30), actor: "Patience Mutasa (owner)", action: "Tariff changed", detail: "Standard Flat: $0.14 → $0.16 /kWh, effective 01 Jan 2026", category: "tariff" },
  { id: "a-8", date: ago(60 * 24 * 30 + 10), actor: "Patience Mutasa (owner)", action: "Tariff assigned", detail: "Unit 1B (Chipo Ncube) assigned Time-of-Use tariff", category: "tariff" },
  { id: "a-9", date: ago(60 * 24 * 45), actor: "ops@solarledger.test", action: "Backfill processed", detail: "Meter M-1004 — 36 missed records backfilled after reset", category: "ingestion" },
  { id: "a-10", date: ago(60 * 24 * 60), actor: "Patience Mutasa (owner)", action: "Logged in", detail: "Owner session started", category: "auth" },
];
