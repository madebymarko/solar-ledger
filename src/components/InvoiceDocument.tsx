import { Invoice, Tenant, Property, Tariff } from "@/lib/types";
import { formatMoney, formatKwh, formatDate } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

export function InvoiceDocument({
  invoice,
  tenant,
  property,
  tariff,
}: {
  invoice: Invoice;
  tenant: Tenant;
  property: Property;
  tariff: Tariff;
}) {
  const balance = invoice.total - invoice.amountPaid;
  return (
    <div className="print-area mx-auto max-w-3xl rounded-xl border border-ink-200 bg-white p-8 shadow-sm">
      <div className="flex items-start justify-between border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-brand-600">☀ Solar Ledger</span>
          </div>
          <p className="mt-1 text-sm text-ink-600">{property.name}</p>
          <p className="text-xs text-ink-500">
            {property.address}, {property.city}, {property.country}
          </p>
        </div>
        <div className="text-right">
          <h2 className="text-2xl font-bold text-ink-900">INVOICE</h2>
          <p className="text-sm font-medium text-ink-700">{invoice.number}</p>
          <div className="mt-1">
            <StatusBadge status={invoice.status} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 py-6 text-sm">
        <div>
          <p className="stat-label">Billed to</p>
          <p className="mt-1 font-medium text-ink-900">{tenant.name}</p>
          <p className="text-ink-600">{tenant.unit}</p>
          <p className="text-ink-600">{tenant.email}</p>
          <p className="text-ink-600">{tenant.phone}</p>
        </div>
        <div className="text-right">
          <Row k="Issue date" v={formatDate(invoice.issueDate)} />
          <Row k="Due date" v={formatDate(invoice.dueDate)} />
          <Row k="Billing period" v={`${formatDate(invoice.periodStart)} – ${formatDate(invoice.periodEnd)}`} />
          <Row k="Tariff" v={tariff.name} />
        </div>
      </div>

      <div className="rounded-lg border border-ink-200 bg-ink-50 p-4 text-sm">
        <div className="grid grid-cols-3 gap-2">
          <Meta k="Opening read" v={formatKwh(invoice.openingReadingKwh)} />
          <Meta k="Closing read" v={formatKwh(invoice.closingReadingKwh)} />
          <Meta k="Consumption" v={formatKwh(invoice.consumptionKwh)} />
        </div>
      </div>

      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b border-ink-200 text-left text-xs uppercase text-ink-500">
            <th className="py-2">Description</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Rate</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lineItems.map((li, i) => (
            <tr key={i} className="border-b border-ink-100">
              <td className="py-2.5 text-ink-800">{li.label}</td>
              <td className="py-2.5 text-right text-ink-600">
                {li.quantity} {li.unit}
              </td>
              <td className="py-2.5 text-right text-ink-600">
                {formatMoney(li.rate, invoice.currency)}
              </td>
              <td className="py-2.5 text-right font-medium text-ink-900">
                {formatMoney(li.amount, invoice.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex justify-end">
        <div className="w-64 space-y-1.5 text-sm">
          <Total k="Subtotal" v={formatMoney(invoice.subtotal, invoice.currency)} />
          <Total k={`VAT (${tariff.taxRatePct}%)`} v={formatMoney(invoice.tax, invoice.currency)} />
          <div className="flex justify-between border-t border-ink-200 pt-2 text-base font-bold text-ink-900">
            <span>Total</span>
            <span>{formatMoney(invoice.total, invoice.currency)}</span>
          </div>
          <Total k="Paid" v={`− ${formatMoney(invoice.amountPaid, invoice.currency)}`} />
          <div className="flex justify-between border-t border-ink-200 pt-2 font-semibold text-brand-700">
            <span>Balance due</span>
            <span>{formatMoney(balance, invoice.currency)}</span>
          </div>
        </div>
      </div>

      <p className="mt-8 border-t border-ink-200 pt-4 text-center text-xs text-ink-400">
        Charges are derived from sub-meter readings and the tariff in force for the period. Settlement
        is handled via your property&apos;s payment provider. Thank you.
      </p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-6">
      <span className="text-ink-500">{k}</span>
      <span className="font-medium text-ink-800">{v}</span>
    </div>
  );
}
function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="stat-label">{k}</p>
      <p className="mt-0.5 font-medium text-ink-900">{v}</p>
    </div>
  );
}
function Total({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between text-ink-600">
      <span>{k}</span>
      <span>{v}</span>
    </div>
  );
}
