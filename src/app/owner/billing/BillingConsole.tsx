"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, X, Info, CheckCircle2, CalendarClock } from "lucide-react";
import { InvoiceStatus, Currency } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { CsvButton } from "@/components/CsvButton";

export interface InvoiceRow {
  id: string;
  number: string;
  tenant: string;
  unit: string;
  period: string;
  total: number;
  amountPaid: number;
  currency: Currency;
  status: InvoiceStatus;
}

export interface RunPreviewRow {
  unit: string;
  tenant: string;
  tariff: string;
  kwh: number;
  total: number;
}

const FILTERS: (InvoiceStatus | "all")[] = ["all", "issued", "overdue", "partially_paid", "paid"];

export function BillingConsole({ rows, preview }: { rows: InvoiceRow[]; preview: RunPreviewRow[] }) {
  const [list, setList] = useState<InvoiceRow[]>(rows);
  const [filter, setFilter] = useState<InvoiceStatus | "all">("all");
  const [showRun, setShowRun] = useState(false);
  const [payFor, setPayFor] = useState<InvoiceRow | null>(null);
  const [toast, setToast] = useState("");

  const filtered = filter === "all" ? list : list.filter((r) => r.status === filter);
  const previewTotal = preview.reduce((a, r) => a + r.total, 0);

  function recordPayment(row: InvoiceRow, amount: number) {
    setList((l) =>
      l.map((r) => {
        if (r.id !== row.id) return r;
        const paid = Math.min(r.total, r.amountPaid + amount);
        const status: InvoiceStatus = paid >= r.total ? "paid" : "partially_paid";
        return { ...r, amountPaid: paid, status };
      })
    );
    setPayFor(null);
    setToast(`Payment of ${formatMoney(amount, row.currency)} recorded against ${row.number}.`);
  }

  function runBilling() {
    setShowRun(false);
    setToast(`Billing run complete — ${preview.length} invoices generated, total ${formatMoney(previewTotal)} (demo).`);
  }

  const csv = list.map((r) => ({
    Invoice: r.number,
    Unit: r.unit,
    Tenant: r.tenant,
    Period: r.period,
    "Total (USD)": r.total.toFixed(2),
    "Paid (USD)": r.amountPaid.toFixed(2),
    Status: r.status,
  }));

  return (
    <div>
      {toast && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4 sm:col-span-2">
          <CalendarClock className="text-brand-600" size={22} />
          <div className="flex-1">
            <p className="text-sm font-medium text-ink-900">Next scheduled run: 01 July 2026</p>
            <p className="text-xs text-ink-500">Automatic monthly billing for the June 2026 cycle · {preview.length} active units</p>
          </div>
          <button className="btn-primary" onClick={() => setShowRun(true)}>
            <Play size={16} /> Run now
          </button>
        </div>
        <div className="card p-4">
          <p className="stat-label">June cycle (preview)</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{formatMoney(previewTotal)}</p>
          <p className="text-xs text-ink-500">across {preview.length} units</p>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-ink-300 bg-white p-0.5 text-xs font-medium">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-2.5 py-1 capitalize transition-colors ${filter === f ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-50"}`}
            >
              {f.replace("_", " ")}
            </button>
          ))}
        </div>
        <CsvButton rows={csv} filename="invoices.csv" />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Invoice</th>
                <th className="th">Unit / Tenant</th>
                <th className="th">Period</th>
                <th className="th text-right">Total</th>
                <th className="th text-right">Balance</th>
                <th className="th">Status</th>
                <th className="th text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-ink-50">
                  <td className="td">
                    <Link href={`/owner/billing/${r.id}`} className="font-medium text-brand-600 hover:underline">{r.number}</Link>
                  </td>
                  <td className="td">{r.unit}<span className="block text-xs text-ink-500">{r.tenant}</span></td>
                  <td className="td">{r.period}</td>
                  <td className="td text-right">{formatMoney(r.total, r.currency)}</td>
                  <td className="td text-right">{formatMoney(r.total - r.amountPaid, r.currency)}</td>
                  <td className="td"><StatusBadge status={r.status} /></td>
                  <td className="td text-right">
                    {r.status !== "paid" ? (
                      <button className="text-sm font-medium text-brand-600 hover:underline" onClick={() => setPayFor(r)}>
                        Record payment
                      </button>
                    ) : (
                      <span className="text-xs text-ink-400">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showRun && (
        <Modal title="Run billing — June 2026" onClose={() => setShowRun(false)}>
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-700">
            <Info size={14} /> Preview of invoices that would be generated from current readings &amp; tariffs.
          </div>
          <div className="max-h-72 overflow-y-auto rounded-lg border border-ink-200">
            <table className="w-full text-sm">
              <thead className="bg-ink-50">
                <tr><th className="th">Unit</th><th className="th">Tariff</th><th className="th text-right">kWh</th><th className="th text-right">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {preview.map((p) => (
                  <tr key={p.unit}>
                    <td className="td">{p.unit}</td>
                    <td className="td text-xs">{p.tariff}</td>
                    <td className="td text-right">{p.kwh.toFixed(1)}</td>
                    <td className="td text-right">{formatMoney(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-900">Total: {formatMoney(preview.reduce((a, p) => a + p.total, 0))}</span>
            <button className="btn-primary" onClick={runBilling}><Play size={16} /> Generate invoices</button>
          </div>
        </Modal>
      )}

      {payFor && (
        <PaymentModal row={payFor} onClose={() => setPayFor(null)} onSubmit={recordPayment} />
      )}
    </div>
  );
}

function PaymentModal({
  row,
  onClose,
  onSubmit,
}: {
  row: InvoiceRow;
  onClose: () => void;
  onSubmit: (row: InvoiceRow, amount: number) => void;
}) {
  const balance = row.total - row.amountPaid;
  const [amount, setAmount] = useState(balance);
  const [method, setMethod] = useState("ecocash");
  return (
    <Modal title={`Record payment — ${row.number}`} onClose={onClose}>
      <p className="mb-3 text-sm text-ink-500">Outstanding balance: <span className="font-medium text-ink-900">{formatMoney(balance, row.currency)}</span></p>
      <div className="space-y-3">
        <div>
          <label className="label">Amount ({row.currency})</label>
          <input className="input" type="number" step="0.01" max={balance} value={amount} onChange={(e) => setAmount(+e.target.value)} />
        </div>
        <div>
          <label className="label">Method</label>
          <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="ecocash">EcoCash</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
          </select>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" onClick={() => onSubmit(row, amount)} disabled={amount <= 0}>Record payment</button>
      </div>
    </Modal>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-ink-900">{title}</h3>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
