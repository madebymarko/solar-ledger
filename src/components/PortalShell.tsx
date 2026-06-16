"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun, Menu, X, LogOut } from "lucide-react";
import { CurrencyProvider, CurrencyToggle } from "./CurrencyContext";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
}

export function PortalShell({
  user,
  roleLabel,
  navItems,
  children,
  showCurrency = true,
}: {
  user: { name: string; email: string };
  roleLabel: string;
  navItems: NavItem[];
  children: ReactNode;
  showCurrency?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            isActive(item)
              ? "bg-brand-600 text-white"
              : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
          }`}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <CurrencyProvider>
      <div className="flex min-h-screen bg-ink-50">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-ink-200 bg-white p-4 lg:flex">
          <Brand roleLabel={roleLabel} />
          <div className="mt-6 flex-1">{nav}</div>
          <UserBox user={user} onLogout={logout} />
        </aside>

        {/* Mobile drawer */}
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <aside className="absolute left-0 top-0 flex h-full w-64 flex-col bg-white p-4">
              <div className="flex items-center justify-between">
                <Brand roleLabel={roleLabel} />
                <button onClick={() => setOpen(false)} aria-label="Close menu">
                  <X size={20} />
                </button>
              </div>
              <div className="mt-6 flex-1">{nav}</div>
              <UserBox user={user} onLogout={logout} />
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3">
              <button
                className="lg:hidden"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={22} />
              </button>
              <span className="text-sm font-medium text-ink-500">Borrowdale Mews · Harare</span>
            </div>
            <div className="flex items-center gap-3">
              {showCurrency && <CurrencyToggle />}
              <span className="hidden text-sm text-ink-600 sm:inline">{user.name}</span>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </CurrencyProvider>
  );
}

function Brand({ roleLabel }: { roleLabel: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="rounded-lg bg-brand-600 p-1.5 text-white">
        <Sun size={20} />
      </div>
      <div>
        <p className="text-sm font-bold leading-tight text-ink-900">Solar Ledger</p>
        <p className="text-xs leading-tight text-ink-500">{roleLabel}</p>
      </div>
    </div>
  );
}

function UserBox({
  user,
  onLogout,
}: {
  user: { name: string; email: string };
  onLogout: () => void;
}) {
  return (
    <div className="mt-4 border-t border-ink-200 pt-4">
      <p className="truncate text-sm font-medium text-ink-800">{user.name}</p>
      <p className="truncate text-xs text-ink-500">{user.email}</p>
      <button
        onClick={onLogout}
        className="btn-secondary mt-3 w-full"
      >
        <LogOut size={16} /> Sign out
      </button>
    </div>
  );
}
