import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getInvoice } from "@/data/invoices";
import { getTenant } from "@/data/tenants";
import { getTariff } from "@/data/tariffs";
import { property } from "@/data/property";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/PrintButton";

export default async function OwnerInvoiceView({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  const invoice = getInvoice(invoiceId);
  if (!invoice) notFound();
  const tenant = getTenant(invoice.tenantId)!;
  const tariff = getTariff(invoice.tariffId)!;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between no-print">
        <Link href="/owner/billing" className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-800">
          <ArrowLeft size={16} /> Back to billing
        </Link>
        <PrintButton />
      </div>
      <InvoiceDocument invoice={invoice} tenant={tenant} property={property} tariff={tariff} />
    </div>
  );
}
