"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sun, ShieldCheck, Wrench, Home, ArrowRight, MousePointerClick } from "lucide-react";

export interface DemoAccount {
  group: string;
  name: string;
  sub: string;
  email: string;
  password: string;
  role: "owner" | "operator" | "tenant";
}

const groupIcon: Record<string, React.ReactNode> = {
  "Owner / Admin": <ShieldCheck size={16} />,
  "System Operator": <Wrench size={16} />,
  Tenants: <Home size={16} />,
};

export function LoginForm({ accounts }: { accounts: DemoAccount[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e?: React.FormEvent, creds?: { email: string; password: string }) {
    e?.preventDefault();
    setError("");
    setLoading(true);
    const body = creds ?? { email, password };
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        setLoading(false);
        return;
      }
      router.push(data.redirect);
      router.refresh();
    } catch {
      setError("Network error");
      setLoading(false);
    }
  }

  function fill(acc: DemoAccount) {
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
  }

  const groups = Array.from(new Set(accounts.map((a) => a.group)));

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: branding + form */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-brand-600 p-2 text-white">
              <Sun size={24} />
            </div>
            <div>
              <p className="text-lg font-bold text-ink-900">Solar Ledger</p>
              <p className="text-xs text-ink-500">Solar monitoring &amp; tenant billing</p>
            </div>
          </div>

          <h1 className="mt-8 text-2xl font-bold text-ink-900">Sign in</h1>
          <p className="mt-1 text-sm text-ink-500">
            Prototype demo. Pick an account from the right, or type credentials below.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@solarledger.test"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-400">
            Demo data only — no real meters, payments or personal data.
          </p>
        </div>
      </div>

      {/* Right: clickable credential cards */}
      <div className="border-t border-ink-200 bg-ink-100 px-6 py-10 sm:px-12 lg:border-l lg:border-t-0">
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-700">
            <MousePointerClick size={16} className="text-brand-600" />
            Demo accounts — click to fill, then Sign in
          </div>
          <p className="mt-1 text-xs text-ink-500">
            All accounts share the password <code className="rounded bg-white px-1 py-0.5">{accounts[0]?.password}</code>.
          </p>

          <div className="mt-5 space-y-5">
            {groups.map((group) => (
              <div key={group}>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                  {groupIcon[group]} {group}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {accounts
                    .filter((a) => a.group === group)
                    .map((acc) => (
                      <div
                        key={acc.email}
                        className="group flex items-center justify-between gap-2 rounded-lg border border-ink-200 bg-white p-3 text-left transition-colors hover:border-brand-400 hover:bg-brand-50"
                      >
                        <button onClick={() => fill(acc)} className="min-w-0 flex-1 text-left">
                          <p className="truncate text-sm font-medium text-ink-900">{acc.name}</p>
                          <p className="truncate text-xs text-ink-500">{acc.sub}</p>
                          <p className="mt-0.5 truncate text-xs text-ink-400">{acc.email}</p>
                        </button>
                        <button
                          onClick={() => submit(undefined, { email: acc.email, password: acc.password })}
                          title="Sign in as this user"
                          className="shrink-0 rounded-md p-1.5 text-ink-400 opacity-0 transition-opacity hover:bg-brand-100 hover:text-brand-700 group-hover:opacity-100"
                        >
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
