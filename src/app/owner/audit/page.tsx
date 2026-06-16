import { PageHeader } from "@/components/PageHeader";
import { auditLog } from "@/data/auditLog";
import { formatDateTime } from "@/lib/format";

const categoryStyle: Record<string, string> = {
  tariff: "bg-brand-100 text-brand-700",
  billing: "bg-emerald-100 text-emerald-700",
  tenant: "bg-sky-100 text-sky-700",
  auth: "bg-ink-200 text-ink-700",
  ingestion: "bg-amber-100 text-amber-700",
};

export default function AuditPage() {
  return (
    <div>
      <PageHeader title="Audit log" description="Immutable record of tariff changes, billing runs and administrative actions." />
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">When</th>
                <th className="th">Category</th>
                <th className="th">Actor</th>
                <th className="th">Action</th>
                <th className="th">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {auditLog.map((e) => (
                <tr key={e.id} className="hover:bg-ink-50">
                  <td className="td whitespace-nowrap text-xs">{formatDateTime(e.date)}</td>
                  <td className="td">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${categoryStyle[e.category]}`}>{e.category}</span>
                  </td>
                  <td className="td">{e.actor}</td>
                  <td className="td font-medium text-ink-900">{e.action}</td>
                  <td className="td text-ink-600">{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
