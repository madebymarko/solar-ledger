"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Currency } from "@/lib/types";
import { formatMoney } from "@/lib/format";

interface Ctx {
  currency: Currency;
  setCurrency: (c: Currency) => void;
}

const CurrencyCtx = createContext<Ctx>({ currency: "USD", setCurrency: () => {} });

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("USD");

  useEffect(() => {
    const saved = localStorage.getItem("sl_currency") as Currency | null;
    if (saved === "USD" || saved === "ZWG") setCurrencyState(saved);
  }, []);

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    localStorage.setItem("sl_currency", c);
  };

  return <CurrencyCtx.Provider value={{ currency, setCurrency }}>{children}</CurrencyCtx.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyCtx);
}

// Render a USD-base amount in the currently selected display currency.
export function Money({ usd, className }: { usd: number; className?: string }) {
  const { currency } = useCurrency();
  return <span className={className}>{formatMoney(usd, currency)}</span>;
}

export function CurrencyToggle() {
  const { currency, setCurrency } = useCurrency();
  return (
    <div className="inline-flex rounded-lg border border-ink-300 bg-white p-0.5 text-xs font-medium">
      {(["USD", "ZWG"] as Currency[]).map((c) => (
        <button
          key={c}
          onClick={() => setCurrency(c)}
          className={`rounded-md px-2.5 py-1 transition-colors ${
            currency === c ? "bg-brand-600 text-white" : "text-ink-600 hover:bg-ink-50"
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
