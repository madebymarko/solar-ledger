import { Notification } from "@/lib/types";
import { NOW } from "@/lib/constants";

const ago = (mins: number) => new Date(NOW.getTime() - mins * 60000).toISOString();

export const notifications: Notification[] = [
  // Owner
  { id: "n-1", audience: "owner", kind: "feed_fault", title: "Meter M-1007 stopped reporting", body: "Unit 4A has not sent a reading for over 3 days. Billing for this unit may be affected.", date: ago(60 * 6), read: false },
  { id: "n-2", audience: "owner", kind: "arrears", title: "2 tenants in arrears", body: "Unit 1B and Unit 4B have overdue balances. Total outstanding: see Billing.", date: ago(60 * 20), read: false },
  { id: "n-3", audience: "owner", kind: "abnormal_usage", title: "Abnormal usage — Unit 3B", body: "Nyasha Marufu's consumption is 38% above the 30-day average.", date: ago(60 * 30), read: true },
  { id: "n-4", audience: "owner", kind: "payment_received", title: "Payment received — Unit 2A", body: "Partial payment of $9.20 recorded against INV-2026-0009.", date: ago(60 * 48), read: true },
  { id: "n-5", audience: "owner", kind: "tariff_change", title: "Tariff updated", body: "Standard Flat unit price changed to $0.16/kWh effective 01 Jan 2026.", date: ago(60 * 24 * 30), read: true },

  // Operator
  { id: "n-6", audience: "operator", kind: "feed_fault", title: "Stale feed: M-1007", body: "No readings ingested for meter M-1007 in 74 hours. Last value retained.", date: ago(60 * 6), read: false },
  { id: "n-7", audience: "operator", kind: "feed_fault", title: "12 records quarantined", body: "Malformed timestamps from gateway batch 2026-06-14. Quarantined and logged.", date: ago(60 * 40), read: true },

  // Tenants
  { id: "n-8", audience: "tenant", tenantId: "tenant-2", kind: "invoice_issued", title: "New invoice INV-2026-0006", body: "Your May 2026 invoice is ready. Amount due before 20 June 2026.", date: ago(60 * 24 * 15), read: false },
  { id: "n-9", audience: "tenant", tenantId: "tenant-2", kind: "arrears", title: "Payment overdue", body: "Your April 2026 invoice is past its due date. Please settle to avoid service review.", date: ago(60 * 24 * 30), read: false },
  { id: "n-10", audience: "tenant", tenantId: "tenant-1", kind: "payment_received", title: "Payment received — thank you", body: "We've recorded your payment for INV-2026-0003.", date: ago(60 * 24 * 14), read: true },
  { id: "n-11", audience: "tenant", tenantId: "tenant-1", kind: "invoice_issued", title: "New invoice INV-2026-0003", body: "Your May 2026 invoice is ready.", date: ago(60 * 24 * 15), read: true },
  { id: "n-12", audience: "tenant", tenantId: "tenant-6", kind: "abnormal_usage", title: "Higher than usual usage", body: "Your consumption this week is well above your recent average. Tap Usage to review.", date: ago(60 * 24 * 2), read: false },
  { id: "n-13", audience: "tenant", tenantId: "tenant-3", kind: "invoice_issued", title: "New invoice INV-2026-0009", body: "Your May 2026 invoice is ready. A partial payment has been recorded.", date: ago(60 * 24 * 15), read: false },
];

export function notificationsForOwner(): Notification[] {
  return notifications.filter((n) => n.audience === "owner").sort(byDateDesc);
}
export function notificationsForOperator(): Notification[] {
  return notifications.filter((n) => n.audience === "operator").sort(byDateDesc);
}
export function notificationsForTenant(tenantId: string): Notification[] {
  return notifications
    .filter((n) => n.audience === "tenant" && n.tenantId === tenantId)
    .sort(byDateDesc);
}

function byDateDesc(a: Notification, b: Notification) {
  return b.date.localeCompare(a.date);
}
