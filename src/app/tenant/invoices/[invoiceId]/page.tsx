import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireTenant } from "@/lib/session";
import { getInvoice } from "@/data/invoices";
import { getTariff } from "@/data/tariffs";
import { property } from "@/data/property";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/PrintButton";

export default async function TenantInvoiceView({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { tenant } = await requireTenant();
  const { invoiceId } = await params;
  const invoice = getInvoice(invoiceId);
  if (!invoice) notFound();
  // RBAC: a tenant may only view their own invoices.
  if (invoice.tenantId !== tenant.id) redirect("/tenant/invoices");
  const tariff = getTariff(invoice.tariffId)!;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between no-print">
        <Link href="/tenant/invoices" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800">
          <ArrowLeft size={16} /> Back to invoices
        </Link>
        <PrintButton label="Download / Print" />
      </div>
      <InvoiceDocument invoice={invoice} tenant={tenant} property={property} tariff={tariff} />
    </div>
  );
}
