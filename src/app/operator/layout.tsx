import { requireRole } from "@/lib/session";
import { PortalShell, NavItem } from "@/components/PortalShell";
import { Activity, ListChecks, ShieldAlert } from "lucide-react";

export default async function OperatorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("operator");
  const sz = 18;
  const nav: NavItem[] = [
    { href: "/operator", label: "Feed status", icon: <Activity size={sz} />, exact: true },
    { href: "/operator/ingestion", label: "Ingestion log", icon: <ListChecks size={sz} /> },
    { href: "/operator/quarantine", label: "Quarantine", icon: <ShieldAlert size={sz} /> },
  ];
  return (
    <PortalShell user={{ name: user.name, email: user.email }} roleLabel="System Operator" navItems={nav} showCurrency={false}>
      {children}
    </PortalShell>
  );
}
