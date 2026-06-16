import { requireRole } from "@/lib/session";
import { PortalShell, NavItem } from "@/components/PortalShell";
import {
  LayoutDashboard,
  Users,
  Tags,
  ReceiptText,
  Sun,
  Activity,
  Bell,
  ScrollText,
} from "lucide-react";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("owner");
  const sz = 18;
  const nav: NavItem[] = [
    { href: "/owner", label: "Dashboard", icon: <LayoutDashboard size={sz} />, exact: true },
    { href: "/owner/tenants", label: "Tenants", icon: <Users size={sz} /> },
    { href: "/owner/tariffs", label: "Tariffs", icon: <Tags size={sz} /> },
    { href: "/owner/billing", label: "Billing", icon: <ReceiptText size={sz} /> },
    { href: "/owner/solar", label: "Solar", icon: <Sun size={sz} /> },
    { href: "/owner/feed-health", label: "Feed health", icon: <Activity size={sz} /> },
    { href: "/owner/notifications", label: "Notifications", icon: <Bell size={sz} /> },
    { href: "/owner/audit", label: "Audit log", icon: <ScrollText size={sz} /> },
  ];
  return (
    <PortalShell user={{ name: user.name, email: user.email }} roleLabel="Owner / Admin" navItems={nav}>
      {children}
    </PortalShell>
  );
}
