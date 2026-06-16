import { requireRole } from "@/lib/session";
import { PortalShell, NavItem } from "@/components/PortalShell";
import { Home, BarChart3, ReceiptText, CreditCard, Tag, Bell } from "lucide-react";

export default async function TenantLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("tenant");
  const sz = 18;
  const nav: NavItem[] = [
    { href: "/tenant", label: "Home", icon: <Home size={sz} />, exact: true },
    { href: "/tenant/usage", label: "Usage", icon: <BarChart3 size={sz} /> },
    { href: "/tenant/invoices", label: "Invoices", icon: <ReceiptText size={sz} /> },
    { href: "/tenant/payments", label: "Payments", icon: <CreditCard size={sz} /> },
    { href: "/tenant/tariff", label: "My tariff", icon: <Tag size={sz} /> },
    { href: "/tenant/notifications", label: "Notifications", icon: <Bell size={sz} /> },
  ];
  return (
    <PortalShell user={{ name: user.name, email: user.email }} roleLabel="Tenant" navItems={nav}>
      {children}
    </PortalShell>
  );
}
