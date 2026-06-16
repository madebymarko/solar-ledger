"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Ban, Play, Trash2, Info, X } from "lucide-react";
import { Tenant } from "@/lib/types";
import { Money } from "@/components/CurrencyContext";
import { StatusBadge } from "@/components/StatusBadge";
import { CsvButton } from "@/components/CsvButton";

export interface TenantRow extends Tenant {
  arrears: number;
}

type Opt = { id: string; name?: string; label?: string };

export function TenantsManager({
  initial,
  tariffs,
  meters,
}: {
  initial: TenantRow[];
  tariffs: Opt[];
  meters: Opt[];
}) {
  const [rows, setRows] = useState<TenantRow[]>(initial);
  const [editing, setEditing] = useState<TenantRow | null>(null);
  const [adding, setAdding] = useState(false);

  const tariffName = (id: string) => tariffs.find((t) => t.id === id)?.name ?? id;

  function toggleSuspend(id: string) {
    setRows((r) =>
      r.map((t) => (t.id === id ? { ...t, status: t.status === "active" ? "suspended" : "active" } : t))
    );
  }
  function remove(id: string) {
    setRows((r) => r.filter((t) => t.id !== id));
  }
  function save(t: TenantRow) {
    setRows((r) => {
      const exists = r.some((x) => x.id === t.id);
      return exists ? r.map((x) => (x.id === t.id ? t : x)) : [...r, t];
    });
    setEditing(null);
    setAdding(false);
  }

  const csvRows = rows.map((t) => ({
    Unit: t.unit,
    Tenant: t.name,
    Email: t.email,
    Meter: t.meterId,
    Tariff: tariffName(t.tariffId),
    Status: t.status,
    "Arrears (USD)": t.arrears.toFixed(2),
  }));

  return (
    <div>
      <div className="mb-3 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-700">
        <Info size={14} /> Demo: tenant changes are kept in memory and reset on page reload.
      </div>

      <div className="mb-3 flex justify-end gap-2">
        <CsvButton rows={csvRows} filename="tenants.csv" />
        <button className="btn-primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> Add tenant
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50">
              <tr>
                <th className="th">Unit</th>
                <th className="th">Tenant</th>
                <th className="th">Meter</th>
                <th className="th">Tariff</th>
                <th className="th text-right">Arrears</th>
                <th className="th">Status</th>
                <th className="th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {rows.map((t) => (
                <tr key={t.id} className="hover:bg-ink-50">
                  <td className="td font-medium text-ink-900">
                    <Link href={`/owner/tenants/${t.id}`} className="hover:text-brand-600 hover:underline">
                      {t.unit}
                    </Link>
                  </td>
                  <td className="td">
                    <div>{t.name}</div>
                    <div className="text-xs text-ink-500">{t.email}</div>
                  </td>
                  <td className="td font-mono text-xs">{t.meterId}</td>
                  <td className="td">{tariffName(t.tariffId)}</td>
                  <td className="td text-right">
                    {t.arrears > 0 ? <span className="font-medium text-rose-600"><Money usd={t.arrears} /></span> : "—"}
                  </td>
                  <td className="td"><StatusBadge status={t.status} /></td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <IconBtn title="Edit" onClick={() => setEditing(t)}><Pencil size={15} /></IconBtn>
                      <IconBtn title={t.status === "active" ? "Suspend" : "Activate"} onClick={() => toggleSuspend(t.id)}>
                        {t.status === "active" ? <Ban size={15} /> : <Play size={15} />}
                      </IconBtn>
                      <IconBtn title="Remove" onClick={() => remove(t.id)} danger><Trash2 size={15} /></IconBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(editing || adding) && (
        <TenantModal
          tenant={editing}
          tariffs={tariffs}
          meters={meters}
          onClose={() => {
            setEditing(null);
            setAdding(false);
          }}
          onSave={save}
        />
      )}
    </div>
  );
}

function IconBtn({
  children,
  title,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`rounded-md p-1.5 text-ink-500 hover:bg-ink-100 ${danger ? "hover:text-rose-600" : "hover:text-ink-900"}`}
    >
      {children}
    </button>
  );
}

function TenantModal({
  tenant,
  tariffs,
  meters,
  onClose,
  onSave,
}: {
  tenant: TenantRow | null;
  tariffs: Opt[];
  meters: Opt[];
  onClose: () => void;
  onSave: (t: TenantRow) => void;
}) {
  const [form, setForm] = useState<TenantRow>(
    tenant ?? {
      id: `tenant-${Date.now()}`,
      unit: "",
      name: "",
      email: "",
      phone: "",
      propertyId: "prop-1",
      meterId: meters[0]?.id ?? "",
      tariffId: tariffs[0]?.id ?? "",
      status: "active",
      moveInDate: new Date().toISOString().slice(0, 10),
      arrears: 0,
    }
  );
  const set = (k: keyof TenantRow, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-ink-900">{tenant ? "Edit tenant" : "Add tenant"}</h3>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        <div className="space-y-3">
          <Field label="Unit"><input className="input" value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="Unit 5A" /></Field>
          <Field label="Full name"><input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Email"><input className="input" value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Phone"><input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Meter">
              <select className="input" value={form.meterId} onChange={(e) => set("meterId", e.target.value)}>
                {meters.map((m) => <option key={m.id} value={m.id}>{m.label ?? m.id}</option>)}
              </select>
            </Field>
            <Field label="Tariff">
              <select className="input" value={form.tariffId} onChange={(e) => set("tariffId", e.target.value)}>
                {tariffs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => onSave(form)}>Save</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
