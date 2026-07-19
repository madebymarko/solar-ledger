import { Meter } from "@/lib/types";
import { NOW } from "@/lib/constants";

const iso = (d: Date) => d.toISOString();
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86400000);
const hoursAgo = (n: number) => new Date(NOW.getTime() - n * 3600000);

export const meters: Meter[] = [
  { id: "M-1001", serial: "DDS666-1001", unit: "Unit 1A", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.2)), installDate: "2025-02-10" },
  { id: "M-1002", serial: "DDS666-1002", unit: "Unit 1B", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.3)), installDate: "2025-02-10" },
  { id: "M-1003", serial: "DDS666-1003", unit: "Unit 2A", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.2)), installDate: "2025-02-10" },
  { id: "M-1004", serial: "DDS666-1004", unit: "Unit 2B", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.4)), installDate: "2025-02-12" },
  { id: "M-1005", serial: "DDS666-1005", unit: "Unit 3A", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.2)), installDate: "2025-02-12" },
  { id: "M-1006", serial: "DDS666-1006", unit: "Unit 3B", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.3)), installDate: "2025-02-12" },
  // Stale feed — stopped reporting ~3 days ago (drives a feed-fault alert, FR-DI-05).
  { id: "M-1007", serial: "DDS666-1007", unit: "Unit 4A", propertyId: "prop-1", source: "meter", status: "stale", lastReadingAt: iso(daysAgo(3.1)), installDate: "2025-02-15" },
  { id: "M-1008", serial: "DDS666-1008", unit: "Unit 4B", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.5)), installDate: "2025-02-15" },
  // Live Deye Cloud feed (Unit 5A). Kept as source "meter" so it still appears in
  // subMeters and every owner-side roll-up; the live binding lives in the Deye config.
  { id: "M-1009", serial: "DEYE-SUN-5K-SG04LP1", unit: "Unit 5A", propertyId: "prop-1", source: "meter", status: "reporting", lastReadingAt: iso(hoursAgo(0.1)), installDate: "2026-01-15" },
  // Inverter feed (site-level generation).
  { id: "INV-01", serial: "SOLIS-S6-50K-01", unit: "Site Inverter", propertyId: "prop-1", source: "inverter", status: "reporting", lastReadingAt: iso(hoursAgo(0.1)), installDate: "2025-02-01" },
];

export const subMeters = meters.filter((m) => m.source === "meter");
export const inverter = meters.find((m) => m.source === "inverter")!;

export function getMeter(id: string): Meter | undefined {
  return meters.find((m) => m.id === id);
}
