import { Currency } from "./types";
import { USD_TO_ZWG } from "./constants";

export function convert(amountUsd: number, currency: Currency): number {
  return currency === "USD" ? amountUsd : amountUsd * USD_TO_ZWG;
}

export function formatMoney(amountUsd: number, currency: Currency = "USD"): string {
  const value = convert(amountUsd, currency);
  const symbol = currency === "USD" ? "$" : "ZWG ";
  return `${symbol}${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatKwh(kwh: number): string {
  return `${kwh.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} kWh`;
}

export function formatPower(w: number): string {
  if (Math.abs(w) >= 1000) {
    return `${(w / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} kW`;
  }
  return `${Math.round(w)} W`;
}

export function formatDate(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// Human "x days ago"
export function relativeTime(iso: string | Date, now: Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const diffMs = now.getTime() - d.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return `${days} d ago`;
}
