// Core domain types for Solar Ledger — mirrors the SRS §8 data model.

export type Role = "owner" | "tenant" | "operator";

export interface User {
  id: string;
  email: string;
  password: string; // prototype only — plaintext demo credential, never do this in production
  name: string;
  role: Role;
  tenantId?: string; // set for tenant users, links to a Tenant
  phone?: string;
}

export interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  timezone: string;
  baseCurrency: Currency;
  inverterModel: string;
  pvCapacityKwp: number;
}

export type Currency = "USD" | "ZWG";

export type TenantStatus = "active" | "suspended";

export interface Tenant {
  id: string;
  unit: string; // e.g. "Unit 3B"
  name: string;
  email: string;
  phone: string;
  propertyId: string;
  meterId: string;
  tariffId: string;
  status: TenantStatus;
  moveInDate: string; // ISO date
}

export type MeterStatus = "reporting" | "stale" | "fault";

export interface Meter {
  id: string; // meter_id from the feed — billing key
  serial: string;
  unit: string;
  propertyId: string;
  source: "meter" | "inverter";
  status: MeterStatus;
  lastReadingAt: string; // ISO datetime
  installDate: string;
}

// Time-series cumulative reading (SRS §4.3)
export interface Reading {
  meterId: string;
  timestamp: string; // ISO, UTC
  energyImportKwh: number; // cumulative lifetime kWh
  activePowerW: number; // instantaneous
  voltage?: number;
}

// Site-level solar generation time-series
export interface GenerationPoint {
  timestamp: string;
  generationKw: number; // instantaneous PV output
  generationKwhCumulative: number;
  gridImportKw: number;
  gridExportKw: number;
}

export type TariffType = "flat" | "tou" | "stepped";

export interface TouBand {
  label: string; // "Peak" | "Off-peak"
  startHour: number; // inclusive 0-23
  endHour: number; // exclusive
  rate: number; // price per kWh
}

export interface SteppedBlock {
  upToKwh: number | null; // null = no upper bound
  rate: number;
}

export interface Tariff {
  id: string;
  name: string;
  type: TariffType;
  currency: Currency;
  flatRate?: number; // for flat
  touBands?: TouBand[]; // for tou
  steppedBlocks?: SteppedBlock[]; // for stepped
  fixedMonthlyCharge: number; // standing levy
  taxRatePct: number; // e.g. 14.5 (VAT)
  effectiveFrom: string; // ISO date
  supersededBy?: string; // id of newer tariff version (retained history)
  scope: "property" | "tenant" | "group";
  description: string;
}

export type InvoiceStatus = "issued" | "paid" | "partially_paid" | "overdue";

export interface InvoiceLineItem {
  label: string;
  quantity: number; // kWh or 1 for fixed
  unit: string; // "kWh" | "month"
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  number: string; // human invoice number
  tenantId: string;
  tariffId: string;
  periodStart: string; // ISO date
  periodEnd: string;
  issueDate: string;
  dueDate: string;
  currency: Currency;
  openingReadingKwh: number;
  closingReadingKwh: number;
  consumptionKwh: number;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  amountPaid: number;
  status: InvoiceStatus;
}

export type PaymentMethod = "ecocash" | "bank_transfer" | "cash" | "card";

export interface Payment {
  id: string;
  tenantId: string;
  invoiceId: string;
  date: string;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  reference: string;
}

export type NotificationKind =
  | "invoice_issued"
  | "payment_received"
  | "abnormal_usage"
  | "feed_fault"
  | "arrears"
  | "tariff_change";

export interface Notification {
  id: string;
  audience: Role;
  tenantId?: string;
  kind: NotificationKind;
  title: string;
  body: string;
  date: string;
  read: boolean;
}

export interface AuditEvent {
  id: string;
  date: string;
  actor: string;
  action: string;
  detail: string;
  category: "tariff" | "billing" | "tenant" | "auth" | "ingestion";
}

// Ingestion / feed health (operator view)
export type IngestionStatus = "accepted" | "duplicate" | "quarantined" | "backfilled";

export interface IngestionLogEntry {
  id: string;
  timestamp: string;
  meterId: string;
  status: IngestionStatus;
  detail: string;
  records: number;
}
