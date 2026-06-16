import { Sun, Zap, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { GenerationAreaChart, GridFlowChart, SolarShareDonut, GridPoint } from "@/components/charts";
import { getGenerationInRange } from "@/data/readings";
import { property } from "@/data/property";
import { inverter } from "@/data/meters";
import { ownerTotals, todayRange } from "@/lib/metrics";
import { NOW, TZ_OFFSET_HOURS } from "@/lib/constants";
import { formatKwh, formatPower, formatDate, relativeTime } from "@/lib/format";

function dailyGridFlow(): GridPoint[] {
  const pts = getGenerationInRange(new Date(NOW.getTime() - 30 * 86400000), NOW);
  const map = new Map<string, GridPoint>();
  for (const p of pts) {
    const local = new Date(new Date(p.timestamp).getTime() + TZ_OFFSET_HOURS * 3600000);
    const key = local.toISOString().slice(0, 10);
    const label = local.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    const cur = map.get(key) ?? { label, generation: 0, import: 0, export: 0 };
    cur.generation += p.generationKw;
    cur.import += p.gridImportKw;
    cur.export += p.gridExportKw;
    map.set(key, cur);
  }
  return Array.from(map.values()).map((g) => ({
    label: g.label,
    generation: Math.round(g.generation * 10) / 10,
    import: Math.round(g.import * 10) / 10,
    export: Math.round(g.export * 10) / 10,
  }));
}

export default function SolarPage() {
  const totals = ownerTotals();
  const todayPts = getGenerationInRange(todayRange().from, NOW);
  const todayHourly = todayPts.map((p) => ({ label: new Date(new Date(p.timestamp).getTime() + TZ_OFFSET_HOURS * 3600000).toLocaleTimeString("en-GB", { hour: "2-digit" }), kwh: p.generationKw }));
  const currentPowerKw = todayPts.length ? todayPts[todayPts.length - 1].generationKw : 0;
  const peakToday = todayPts.reduce((m, p) => Math.max(m, p.generationKw), 0);

  const selfConsumed = Math.max(0, totals.generation30dKwh - totals.gridExport30dKwh);
  const grid = dailyGridFlow();

  return (
    <div>
      <PageHeader
        title="Solar &amp; inverter monitoring"
        description={`${property.inverterModel} · ${property.pvCapacityKwp} kWp · site-level generation and grid flow`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Generating now" value={formatPower(currentPowerKw * 1000)} sub={`Peak today ${formatPower(peakToday * 1000)}`} icon={<Sun size={18} />} accent="brand" />
        <StatCard label="Generation (30d)" value={formatKwh(totals.generation30dKwh)} sub={`Today ${formatKwh(totals.generationTodayKwh)}`} icon={<Zap size={18} />} accent="emerald" />
        <StatCard label="Grid import (30d)" value={formatKwh(totals.gridImport30dKwh)} sub="Drawn from utility" icon={<ArrowDownToLine size={18} />} accent="ink" />
        <StatCard label="Grid export (30d)" value={formatKwh(totals.gridExport30dKwh)} sub="Fed back (recorded only)" icon={<ArrowUpFromLine size={18} />} accent="sky" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold text-ink-900">Generation today (hourly)</h2>
          <GenerationAreaChart data={todayHourly} />
        </div>
        <div className="card p-4">
          <h2 className="mb-3 font-semibold text-ink-900">Solar use (30d)</h2>
          <SolarShareDonut solar={selfConsumed} grid={totals.gridExport30dKwh} />
          <p className="mt-2 text-center text-xs text-ink-500">Self-consumed vs exported</p>
        </div>
      </div>

      <div className="mt-4 card p-4">
        <h2 className="mb-3 font-semibold text-ink-900">Generation &amp; grid flow (last 30 days)</h2>
        <GridFlowChart data={grid} />
        <p className="mt-2 text-xs text-ink-500">
          Net-metering note: export is recorded for future reconciliation only — the platform performs no utility credit settlement (SRS §9.3).
        </p>
      </div>

      <div className="mt-4 card p-4">
        <h2 className="mb-3 font-semibold text-ink-900">Inverter status &amp; alarms</h2>
        <div className="mb-3 flex items-center gap-2 text-sm">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <span className="font-medium text-ink-900">{inverter.id} · Normal</span>
          <span className="text-ink-500">· last telemetry {relativeTime(inverter.lastReadingAt, NOW)}</span>
        </div>
        <ul className="space-y-2 text-sm">
          <AlarmRow level="info" text="Grid-tie sync OK" date={formatDate(NOW)} />
          <AlarmRow level="warn" text="Over-voltage (L2) briefly exceeded threshold — auto-cleared" date={formatDate(new Date(NOW.getTime() - 6 * 86400000))} />
          <AlarmRow level="warn" text="Reduced output during grid outage window — resumed" date={formatDate(new Date(NOW.getTime() - 18 * 86400000))} />
        </ul>
      </div>
    </div>
  );
}

function AlarmRow({ level, text, date }: { level: "info" | "warn"; text: string; date: string }) {
  return (
    <li className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2">
      <span className="flex items-center gap-2">
        {level === "warn" ? <AlertTriangle size={15} className="text-amber-500" /> : <CheckCircle2 size={15} className="text-emerald-600" />}
        <span className="text-ink-700">{text}</span>
      </span>
      <span className="text-xs text-ink-400">{date}</span>
    </li>
  );
}
