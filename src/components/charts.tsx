"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export interface Point {
  label: string;
  kwh: number;
}

const axis = { fontSize: 11, fill: "#64748b" };

export function ConsumptionBarChart({
  data,
  color = "#ea580c",
  unit = "kWh",
}: {
  data: Point[];
  color?: string;
  unit?: string;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis dataKey="label" tick={axis} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={axis} />
          <Tooltip
            formatter={(v: number) => [`${v.toFixed(2)} ${unit}`, "Consumption"]}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Bar dataKey="kwh" fill={color} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface UsageSeries {
  hour: Point[];
  day: Point[];
  week: Point[];
  month: Point[];
}

const GRAINS: { key: keyof UsageSeries; label: string }[] = [
  { key: "hour", label: "Hourly" },
  { key: "day", label: "Daily" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
];

function GrainPicker({
  grain,
  onChange,
}: {
  grain: keyof UsageSeries;
  onChange: (g: keyof UsageSeries) => void;
}) {
  return (
    <div className="mb-3 inline-flex rounded-lg border border-ink-300 bg-white p-0.5 text-xs font-medium">
      {GRAINS.map((g) => (
        <button
          key={g.key}
          onClick={() => onChange(g.key)}
          className={`rounded-md px-3 py-1.5 transition-colors ${
            grain === g.key ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-50"
          }`}
        >
          {g.label}
        </button>
      ))}
    </div>
  );
}

export function UsageExplorer({ series }: { series: UsageSeries }) {
  const [grain, setGrain] = useState<keyof UsageSeries>("day");
  return (
    <div>
      <GrainPicker grain={grain} onChange={setGrain} />
      <ConsumptionBarChart data={series[grain]} />
    </div>
  );
}

/**
 * Generic bar chart for any Deye-sourced metric. Mirrors ConsumptionBarChart's
 * styling but lets the caller name the series, pick a colour, and choose how
 * values are formatted — SOC is a percentage, the rest are energy.
 */
export function MetricBarChart({
  data,
  color = "#ea580c",
  unit = "kWh",
  name = "Value",
  decimals = 2,
  domain,
}: {
  data: Point[];
  color?: string;
  unit?: string;
  name?: string;
  decimals?: number;
  domain?: [number, number];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis dataKey="label" tick={axis} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={axis} domain={domain} />
          <Tooltip
            formatter={(v: number) => [`${v.toFixed(decimals)} ${unit}`, name]}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Bar dataKey="kwh" fill={color} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** MetricBarChart plus the hourly/daily/weekly/monthly segmented control. */
export function MetricExplorer({
  series,
  color,
  unit,
  name,
  decimals,
  domain,
  defaultGrain = "day",
}: {
  series: UsageSeries;
  color?: string;
  unit?: string;
  name?: string;
  decimals?: number;
  domain?: [number, number];
  defaultGrain?: keyof UsageSeries;
}) {
  const [grain, setGrain] = useState<keyof UsageSeries>(defaultGrain);
  return (
    <div>
      <GrainPicker grain={grain} onChange={setGrain} />
      <MetricBarChart
        data={series[grain]}
        color={color}
        unit={unit}
        name={name}
        decimals={decimals}
        domain={domain}
      />
    </div>
  );
}

export function GenerationAreaChart({ data }: { data: Point[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="genFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.6} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis dataKey="label" tick={axis} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={axis} />
          <Tooltip
            formatter={(v: number) => [`${v.toFixed(2)} kWh`, "Generation"]}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Area type="monotone" dataKey="kwh" stroke="#d97706" strokeWidth={2} fill="url(#genFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface PowerPoint {
  label: string;
  power: number;
}

export function PowerLineChart({ data }: { data: PowerPoint[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis dataKey="label" tick={axis} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={axis} />
          <Tooltip
            formatter={(v: number) => [`${Math.round(v)} W`, "Power"]}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Line type="monotone" dataKey="power" stroke="#0284c7" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SolarShareDonut({ solar, grid }: { solar: number; grid: number }) {
  const data = [
    { name: "Solar", value: Math.max(0, solar) },
    { name: "Grid", value: Math.max(0, grid) },
  ];
  const colors = ["#f59e0b", "#64748b"];
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={2}>
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i]} />
            ))}
          </Pie>
          <Tooltip formatter={(v: number) => `${v.toFixed(1)} kWh`} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface Split {
  solar: number;
  grid: number;
}

export interface SplitSeries {
  hour: Split;
  day: Split;
  week: Split;
  month: Split;
}

/** Wording for the caption under each grain — "in the last …". */
const SPLIT_PERIOD: Record<keyof SplitSeries, string> = {
  hour: "in the last hour",
  day: "in the last 24 hours",
  week: "in the last 7 days",
  month: "in the last 30 days",
};

/**
 * Solar-vs-grid donut with its own interval picker. Defaults to monthly: over
 * an hour the split swings wildly (100% grid at night), so the longer window is
 * the more meaningful headline.
 */
export function SolarShareExplorer({ series }: { series: SplitSeries }) {
  const [grain, setGrain] = useState<keyof SplitSeries>("month");
  const { solar, grid } = series[grain];
  const total = solar + grid;
  const pct = total > 0 ? Math.round((solar / total) * 100) : 0;

  return (
    <div>
      <GrainPicker grain={grain} onChange={setGrain} />
      {total > 0 ? (
        <>
          <SolarShareDonut solar={solar} grid={grid} />
          <p className="mt-2 text-center text-xs text-ink-500">
            {pct}% of your electricity came from solar {SPLIT_PERIOD[grain]} — {solar.toFixed(1)} kWh
            you did not buy from the grid.
          </p>
        </>
      ) : (
        <div className="flex h-56 items-center justify-center">
          <p className="text-center text-sm text-ink-400">
            No usage recorded {SPLIT_PERIOD[grain]}.
          </p>
        </div>
      )}
    </div>
  );
}

// Generation vs grid import/export multi-series (site solar view).
export interface GridPoint {
  label: string;
  generation: number;
  import: number;
  export: number;
}

export function GridFlowChart({ data }: { data: GridPoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" vertical={false} />
          <XAxis dataKey="label" tick={axis} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={axis} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => `${v.toFixed(1)} kWh`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area type="monotone" dataKey="generation" name="Generation" stroke="#d97706" fill="#fde68a" fillOpacity={0.5} />
          <Area type="monotone" dataKey="import" name="Grid import" stroke="#64748b" fill="#cbd5e1" fillOpacity={0.4} />
          <Area type="monotone" dataKey="export" name="Grid export" stroke="#0284c7" fill="#bae6fd" fillOpacity={0.4} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
