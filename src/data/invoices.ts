import { Invoice, Payment, PaymentMethod, InvoiceStatus } from "@/lib/types";
import { NOW } from "@/lib/constants";
import { tenants } from "./tenants";
import { getTariff } from "./tariffs";
import { computeBill } from "@/lib/billing";

const round2 = (n: number) => Math.round(n * 100) / 100;

// Billing months covered by the seeded data (data spans ~last 90 days).
interface Cycle {
  label: string;
  start: string; // ISO with TZ
  end: string;
  issue: string;
  due: string;
}
const cycles: Cycle[] = [
  {
    label: "March 2026",
    start: "2026-03-01T00:00:00+02:00",
    end: "2026-03-31T23:59:59+02:00",
    issue: "2026-04-01",
    due: "2026-04-15",
  },
  {
    label: "April 2026",
    start: "2026-04-01T00:00:00+02:00",
    end: "2026-04-30T23:59:59+02:00",
    issue: "2026-05-01",
    due: "2026-05-15",
  },
  {
    label: "May 2026",
    start: "2026-05-01T00:00:00+02:00",
    end: "2026-05-31T23:59:59+02:00",
    issue: "2026-06-01",
    due: "2026-06-20",
  },
];

// Fraction of each invoice that has been paid, by tenant + cycle index,
// chosen to showcase every invoice status.
function paidFraction(tenantIdx: number, cycleIdx: number): number {
  // March (0): everyone settled.
  if (cycleIdx === 0) return 1;
  // April (1): two tenants in arrears.
  if (cycleIdx === 1) return tenantIdx === 1 || tenantIdx === 7 ? 0 : 1;
  // May (2): the latest cycle — mixed.
  if (tenantIdx === 0) return 1; // paid early
  if (tenantIdx === 2) return 0.5; // partial
  return 0; // issued (due date still in the future)
}

const methods: PaymentMethod[] = ["ecocash", "bank_transfer", "cash", "card"];

const invoiceList: Invoice[] = [];
const paymentList: Payment[] = [];
let invSeq = 1;
let paySeq = 1;

tenants.forEach((tenant, ti) => {
  const tariff = getTariff(tenant.tariffId)!;
  cycles.forEach((cycle, ci) => {
    const from = new Date(cycle.start);
    const to = new Date(cycle.end);
    const bill = computeBill(tenant.meterId, tariff, from, to);
    if (bill.consumptionKwh <= 0 && bill.subtotal <= tariff.fixedMonthlyCharge) {
      // skip empty cycles (e.g. before move-in / stale with no data)
    }

    const frac = tenant.status === "suspended" && ci === 2 ? 0 : paidFraction(ti, ci);
    const amountPaid = round2(bill.total * frac);
    const dueDate = new Date(`${cycle.due}T00:00:00+02:00`);

    let status: InvoiceStatus;
    if (frac >= 1) status = "paid";
    else if (frac > 0) status = "partially_paid";
    else status = dueDate < NOW ? "overdue" : "issued";

    const number = `INV-2026-${String(invSeq).padStart(4, "0")}`;
    const id = `inv-${tenant.id}-${ci}`;
    invoiceList.push({
      id,
      number,
      tenantId: tenant.id,
      tariffId: tariff.id,
      periodStart: cycle.start,
      periodEnd: cycle.end,
      issueDate: `${cycle.issue}T08:00:00+02:00`,
      dueDate: `${cycle.due}T00:00:00+02:00`,
      currency: tariff.currency,
      openingReadingKwh: bill.openingReadingKwh,
      closingReadingKwh: bill.closingReadingKwh,
      consumptionKwh: bill.consumptionKwh,
      lineItems: bill.lineItems,
      subtotal: bill.subtotal,
      tax: bill.tax,
      total: bill.total,
      amountPaid,
      status,
    });
    invSeq++;

    if (amountPaid > 0) {
      const payDate = new Date(new Date(cycle.issue).getTime() + 6 * 86400000);
      paymentList.push({
        id: `pay-${String(paySeq).padStart(4, "0")}`,
        tenantId: tenant.id,
        invoiceId: id,
        date: payDate.toISOString(),
        amount: amountPaid,
        currency: tariff.currency,
        method: methods[(ti + ci) % methods.length],
        reference: `PMT${(1000 + paySeq).toString()}`,
      });
      paySeq++;
    }
  });
});

export const invoices: Invoice[] = invoiceList;
export const payments: Payment[] = paymentList;

export function getInvoice(id: string): Invoice | undefined {
  return invoices.find((i) => i.id === id);
}
export function invoicesForTenant(tenantId: string): Invoice[] {
  return invoices
    .filter((i) => i.tenantId === tenantId)
    .sort((a, b) => b.periodStart.localeCompare(a.periodStart));
}
export function paymentsForTenant(tenantId: string): Payment[] {
  return payments
    .filter((p) => p.tenantId === tenantId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

// Outstanding balance (arrears) for a tenant.
export function arrearsForTenant(tenantId: string): number {
  return round2(
    invoicesForTenant(tenantId)
      .filter((i) => i.status === "overdue" || i.status === "partially_paid")
      .reduce((a, i) => a + (i.total - i.amountPaid), 0)
  );
}
