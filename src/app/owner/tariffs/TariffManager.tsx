"use client";

import { useState } from "react";
import { Pencil, Info, X, Clock, Users } from "lucide-react";
import { Tariff } from "@/lib/types";
import { formatMoney, formatDate } from "@/lib/format";

const typeLabel: Record<string, string> = {
  flat: "Flat rate",
  tou: "Time-of-use",
  stepped: "Stepped / block",
};

export function TariffManager({
  tariffs,
  assignments,
}: {
  tariffs: Tariff[];
  assignments: Record<string, number>;
}) {
  const [list, setList] = useState<Tariff[]>(tariffs);
  const [editing, setEditing] = useState<Tariff | null>(null);
  const [note, setNote] = useState("");

  const active = list.filter((t) => !t.supersededBy);
  const history = list.filter((t) => t.supersededBy);

  function saveNewVersion(updated: Tariff) {
    // Simulate prospective change: mark old as superseded, add a new version.
    const newId = `${updated.id}-v${Date.now()}`;
    setList((l) =>
      l
        .map((t) => (t.id === updated.id ? { ...t, supersededBy: newId } : t))
        .concat({ ...updated, id: newId })
    );
    setNote(`${updated.name} updated — new version effective ${formatDate(updated.effectiveFrom)} (demo, in memory).`);
    setEditing(null);
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-700">
        <Info size={14} /> Editing a price creates a new prospective version and retains the old one as history (demo: in memory).
      </div>
      {note && <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{note}</div>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {active.map((t) => (
          <div key={t.id} className="card flex flex-col p-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">{typeLabel[t.type]}</span>
                <h3 className="mt-2 font-semibold text-ink-900">{t.name}</h3>
              </div>
              <button className="rounded-md p-1.5 text-ink-500 hover:bg-ink-100" title="Edit price" onClick={() => setEditing(t)}>
                <Pencil size={15} />
              </button>
            </div>
            <p className="mt-1 text-sm text-ink-500">{t.description}</p>

            <div className="mt-3 space-y-1 text-sm">
              {t.type === "flat" && <Rate label="Unit price" value={`${formatMoney(t.flatRate ?? 0, t.currency)} / kWh`} />}
              {t.type === "tou" &&
                t.touBands?.map((b, i) => (
                  <Rate key={i} label={`${b.label} (${b.startHour}:00–${b.endHour}:00)`} value={`${formatMoney(b.rate, t.currency)} / kWh`} />
                ))}
              {t.type === "stepped" &&
                t.steppedBlocks?.map((b, i) => (
                  <Rate key={i} label={b.upToKwh === null ? "Above last block" : `Up to ${b.upToKwh} kWh`} value={`${formatMoney(b.rate, t.currency)} / kWh`} />
                ))}
              <Rate label="Fixed monthly" value={formatMoney(t.fixedMonthlyCharge, t.currency)} />
              <Rate label="VAT" value={`${t.taxRatePct}%`} />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3 text-xs text-ink-500">
              <span className="flex items-center gap-1"><Clock size={13} /> from {formatDate(t.effectiveFrom)}</span>
              <span className="flex items-center gap-1"><Users size={13} /> {assignments[t.id] ?? 0} unit(s)</span>
            </div>
          </div>
        ))}
      </div>

      {history.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-500">Tariff history (retained)</h2>
          <div className="card divide-y divide-ink-100">
            {history.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <span className="font-medium text-ink-800">{t.name}</span>
                  <span className="ml-2 text-ink-500">{typeLabel[t.type]}</span>
                </div>
                <div className="text-right text-ink-500">
                  {t.type === "flat" && <span>{formatMoney(t.flatRate ?? 0, t.currency)}/kWh · </span>}
                  effective {formatDate(t.effectiveFrom)} → superseded
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {editing && <TariffModal tariff={editing} onClose={() => setEditing(null)} onSave={saveNewVersion} />}
    </div>
  );
}

function Rate({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-500">{label}</span>
      <span className="font-medium text-ink-900">{value}</span>
    </div>
  );
}

function TariffModal({
  tariff,
  onClose,
  onSave,
}: {
  tariff: Tariff;
  onClose: () => void;
  onSave: (t: Tariff) => void;
}) {
  const [flatRate, setFlatRate] = useState(tariff.flatRate ?? 0);
  const [fixed, setFixed] = useState(tariff.fixedMonthlyCharge);
  const [tax, setTax] = useState(tariff.taxRatePct);
  const [effective, setEffective] = useState(new Date().toISOString().slice(0, 10));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-ink-900">Change price — {tariff.name}</h3>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        <div className="space-y-3">
          {tariff.type === "flat" && (
            <div>
              <label className="label">Unit price ({tariff.currency}/kWh)</label>
              <input className="input" type="number" step="0.01" value={flatRate} onChange={(e) => setFlatRate(+e.target.value)} />
            </div>
          )}
          {tariff.type !== "flat" && (
            <p className="rounded-lg bg-ink-50 p-2 text-xs text-ink-500">
              Band / block rates for {tariff.type === "tou" ? "time-of-use" : "stepped"} tariffs are edited per band in the full editor. This demo edits the common fields below.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Fixed monthly ({tariff.currency})</label>
              <input className="input" type="number" step="0.01" value={fixed} onChange={(e) => setFixed(+e.target.value)} />
            </div>
            <div>
              <label className="label">VAT (%)</label>
              <input className="input" type="number" step="0.1" value={tax} onChange={(e) => setTax(+e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Effective from</label>
            <input className="input" type="date" value={effective} onChange={(e) => setEffective(e.target.value)} />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            onClick={() =>
              onSave({ ...tariff, flatRate, fixedMonthlyCharge: fixed, taxRatePct: tax, effectiveFrom: effective, supersededBy: undefined })
            }
          >
            Save new version
          </button>
        </div>
      </div>
    </div>
  );
}
