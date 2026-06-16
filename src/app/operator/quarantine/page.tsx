import { ShieldAlert, Info } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { ingestionLog } from "@/data/feedHealth";
import { formatDateTime } from "@/lib/format";

export default function QuarantinePage() {
  const quarantined = ingestionLog.filter((e) => e.status === "quarantined");
  const total = quarantined.reduce((a, e) => a + e.records, 0);

  return (
    <div>
      <PageHeader title="Quarantine" description="Malformed or invalid records held out of the time-series store for review." />

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-700">
        <Info size={16} /> Quarantined records never reach billing. Once the source re-supplies corrected values, they are
        back-filled into the correct time slots.
      </div>

      <div className="mb-4 card flex items-center gap-3 p-4">
        <div className="rounded-lg bg-rose-100 p-2 text-rose-600"><ShieldAlert size={20} /></div>
        <div>
          <p className="text-2xl font-semibold text-ink-900">{total}</p>
          <p className="text-sm text-ink-500">records quarantined across {quarantined.length} batch(es)</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Detected</th>
                <th className="th">Source</th>
                <th className="th text-right">Records</th>
                <th className="th">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {quarantined.map((e) => (
                <tr key={e.id} className="hover:bg-ink-50">
                  <td className="td whitespace-nowrap text-xs">{formatDateTime(e.timestamp)}</td>
                  <td className="td font-mono text-xs">{e.meterId}</td>
                  <td className="td text-right">{e.records}</td>
                  <td className="td text-ink-600">{e.detail}</td>
                </tr>
              ))}
              {quarantined.length === 0 && (
                <tr><td className="td text-ink-400" colSpan={4}>No quarantined records.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
