import { PageHeader } from "@/components/PageHeader";
import { ingestionLog } from "@/data/feedHealth";
import { formatDateTime } from "@/lib/format";

const statusStyle: Record<string, string> = {
  accepted: "bg-emerald-100 text-emerald-700",
  duplicate: "bg-ink-200 text-ink-600",
  quarantined: "bg-rose-100 text-rose-700",
  backfilled: "bg-sky-100 text-sky-700",
};

export default function IngestionLogPage() {
  return (
    <div>
      <PageHeader
        title="Ingestion log"
        description="Every record is validated against the schema, de-duplicated, and accepted late/out-of-order idempotently."
      />
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Timestamp</th>
                <th className="th">Source</th>
                <th className="th">Status</th>
                <th className="th text-right">Records</th>
                <th className="th">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {ingestionLog.map((e) => (
                <tr key={e.id} className="hover:bg-ink-50">
                  <td className="td whitespace-nowrap text-xs">{formatDateTime(e.timestamp)}</td>
                  <td className="td font-mono text-xs">{e.meterId}</td>
                  <td className="td">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyle[e.status]}`}>{e.status}</span>
                  </td>
                  <td className="td text-right">{e.records}</td>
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
