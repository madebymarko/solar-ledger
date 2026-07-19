import { Tenant } from "@/lib/types";

export const tenants: Tenant[] = [
  { id: "tenant-1", unit: "Unit 1A", name: "Tendai Moyo", email: "tendai@solarledger.test", phone: "+263 77 100 0001", propertyId: "prop-1", meterId: "M-1001", tariffId: "tariff-flat-2026", status: "active", moveInDate: "2025-03-01" },
  { id: "tenant-2", unit: "Unit 1B", name: "Chipo Ncube", email: "chipo@solarledger.test", phone: "+263 77 100 0002", propertyId: "prop-1", meterId: "M-1002", tariffId: "tariff-tou-2026", status: "active", moveInDate: "2025-03-01" },
  { id: "tenant-3", unit: "Unit 2A", name: "Farai Dube", email: "farai@solarledger.test", phone: "+263 77 100 0003", propertyId: "prop-1", meterId: "M-1003", tariffId: "tariff-stepped-2026", status: "active", moveInDate: "2025-03-15" },
  { id: "tenant-4", unit: "Unit 2B", name: "Rudo Chikore", email: "rudo@solarledger.test", phone: "+263 77 100 0004", propertyId: "prop-1", meterId: "M-1004", tariffId: "tariff-flat-2026", status: "active", moveInDate: "2025-04-01" },
  { id: "tenant-5", unit: "Unit 3A", name: "Tatenda Sibanda", email: "tatenda@solarledger.test", phone: "+263 77 100 0005", propertyId: "prop-1", meterId: "M-1005", tariffId: "tariff-tou-2026", status: "active", moveInDate: "2025-04-10" },
  { id: "tenant-6", unit: "Unit 3B", name: "Nyasha Marufu", email: "nyasha@solarledger.test", phone: "+263 77 100 0006", propertyId: "prop-1", meterId: "M-1006", tariffId: "tariff-flat-2026", status: "active", moveInDate: "2025-05-01" },
  { id: "tenant-7", unit: "Unit 4A", name: "Kuda Zhou", email: "kuda@solarledger.test", phone: "+263 77 100 0007", propertyId: "prop-1", meterId: "M-1007", tariffId: "tariff-stepped-2026", status: "active", moveInDate: "2025-05-15" },
  { id: "tenant-8", unit: "Unit 4B", name: "Anesu Phiri", email: "anesu@solarledger.test", phone: "+263 77 100 0008", propertyId: "prop-1", meterId: "M-1008", tariffId: "tariff-flat-2026", status: "suspended", moveInDate: "2025-06-01" },
  // Live feed — this unit's readings come from the Deye Cloud API, not the seed
  // generator. See src/lib/deye/config.ts for the meter-to-station binding.
  { id: "tenant-9", unit: "Unit 5A", name: "Simon Chiutsi", email: "simon@solarledger.test", phone: "+263 77 100 0009", propertyId: "prop-1", meterId: "M-1009", tariffId: "tariff-flat-2026", status: "active", moveInDate: "2026-01-20" },
];

export function getTenant(id: string): Tenant | undefined {
  return tenants.find((t) => t.id === id);
}

export function getTenantByMeter(meterId: string): Tenant | undefined {
  return tenants.find((t) => t.meterId === meterId);
}
