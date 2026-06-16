import { PageHeader } from "@/components/PageHeader";
import { requireTenant } from "@/lib/session";
import { paymentsForTenant, getInvoice } from "@/data/invoices";
import { formatDate, formatMoney } from "@/lib/format";

export default async function TenantPayments() {
  const { tenant } = await requireTenant();
  const payments = paymentsForTenant(tenant.id);
  const total = payments.reduce((a, p) => a + p.amount, 0);

  return (
    <div>
      <PageHeader title="Payment history" description="Payments recorded against your invoices." />

      <div className="mb-4 card p-4">
        <p className="stat-label">Total paid</p>
        <p className="mt-1 text-2xl font-semibold text-ink-900">{formatMoney(total)}</p>
        <p className="text-xs text-ink-500">{payments.length} payment(s)</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Date</th>
                <th className="th">Invoice</th>
                <th className="th">Reference</th>
                <th className="th">Method</th>
                <th className="th text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-ink-50">
                  <td className="td">{formatDate(p.date)}</td>
                  <td className="td">{getInvoice(p.invoiceId)?.number ?? "—"}</td>
                  <td className="td font-mono text-xs">{p.reference}</td>
                  <td className="td capitalize">{p.method.replace("_", " ")}</td>
                  <td className="td text-right font-medium">{formatMoney(p.amount, p.currency)}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td className="td text-ink-400" colSpan={5}>No payments yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
