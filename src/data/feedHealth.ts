import { IngestionLogEntry } from "@/lib/types";
import { NOW } from "@/lib/constants";

const ago = (mins: number) => new Date(NOW.getTime() - mins * 60000).toISOString();

// Ingestion log surfaced to the System Operator (FR-DI-02/04/05/06).
export const ingestionLog: IngestionLogEntry[] = [
  { id: "ig-1", timestamp: ago(3), meterId: "M-1006", status: "accepted", detail: "Reading accepted and written to time-series store", records: 1 },
  { id: "ig-2", timestamp: ago(7), meterId: "INV-01", status: "accepted", detail: "Inverter telemetry batch accepted", records: 1 },
  { id: "ig-3", timestamp: ago(12), meterId: "M-1002", status: "duplicate", detail: "Duplicate of reading already stored — ignored idempotently", records: 1 },
  { id: "ig-4", timestamp: ago(60 * 3), meterId: "M-1003", status: "accepted", detail: "Late record accepted out-of-order and reconciled", records: 1 },
  { id: "ig-5", timestamp: ago(60 * 18), meterId: "M-1005", status: "quarantined", detail: "Malformed timestamp (missing timezone) — quarantined for review", records: 4 },
  { id: "ig-6", timestamp: ago(60 * 40), meterId: "GW-batch", status: "quarantined", detail: "12 records failed schema validation (non-numeric energy_import_kwh)", records: 12 },
  { id: "ig-7", timestamp: ago(60 * 24 * 2), meterId: "M-1004", status: "backfilled", detail: "36 missed records supplied by source and backfilled after meter reset", records: 36 },
  { id: "ig-8", timestamp: ago(60 * 24 * 3 + 60), meterId: "M-1007", status: "accepted", detail: "Last reading before feed went stale", records: 1 },
];

export interface FeedHealthRow {
  meterId: string;
  unit: string;
  status: "reporting" | "stale" | "fault";
  lastReadingAt: string;
}
