import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Money } from "@/components/CurrencyContext";
import { requireTenant } from "@/lib/session";
import { invoicesForTenant, arrearsForTenant } from "@/data/invoices";
import { runningChargesForTenant } from "@/lib/metrics";
import { formatDate, formatMoney } from "@/lib/format";

export default async function TenantInvoices() {
  const { tenant } = await requireTenant();
  const invoices = invoicesForTenant(tenant.id);
  const arrears = arrearsForTenant(tenant.id);
  const running = runningChargesForTenant(tenant.id);

  return (
    <div>
      <PageHeader title="Invoices &amp; statements" description="Your issued invoices and current running charges." />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="stat-label">Current month (running)</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900"><Money usd={running.total} /></p>
          <p className="text-xs text-ink-500">Not yet invoiced</p>
        </div>
        <div className="card p-4">
          <p className="stat-label">Outstanding</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900"><Money usd={arrears} /></p>
          <p className="text-xs text-ink-500">{arrears > 0 ? "Please settle" : "Up to date"}</p>
        </div>
        <div className="card p-4">
          <p className="stat-label">Invoices issued</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{invoices.length}</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Invoice</th>
                <th className="th">Period</th>
                <th className="th">Due</th>
                <th className="th text-right">Total</th>
                <th className="th text-right">Balance</th>
                <th className="th">Status</th>
                <th className="th"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-ink-50">
                  <td className="td font-medium text-ink-900">{inv.number}</td>
                  <td className="td text-xs">{formatDate(inv.periodStart)} – {formatDate(inv.periodEnd)}</td>
                  <td className="td text-xs">{formatDate(inv.dueDate)}</td>
                  <td className="td text-right">{formatMoney(inv.total, inv.currency)}</td>
                  <td className="td text-right">{formatMoney(inv.total - inv.amountPaid, inv.currency)}</td>
                  <td className="td"><StatusBadge status={inv.status} /></td>
                  <td className="td text-right">
                    <Link href={`/tenant/invoices/${inv.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
                      View <ArrowRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
