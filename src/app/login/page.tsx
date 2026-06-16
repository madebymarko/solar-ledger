import { redirect } from "next/navigation";
import { getSessionUser, homePathForRole } from "@/lib/session";
import { users } from "@/data/users";
import { tenants } from "@/data/tenants";
import { DEMO_PASSWORD } from "@/lib/constants";
import { LoginForm, DemoAccount } from "./LoginForm";

export default async function LoginPage() {
  const existing = await getSessionUser();
  if (existing) redirect(homePathForRole(existing.role));

  const owner = users.find((u) => u.role === "owner")!;
  const operator = users.find((u) => u.role === "operator")!;

  const accounts: DemoAccount[] = [
    { group: "Owner / Admin", name: owner.name, sub: "Full access", email: owner.email, password: DEMO_PASSWORD, role: "owner" },
    { group: "System Operator", name: operator.name, sub: "Feed & ingestion health", email: operator.email, password: DEMO_PASSWORD, role: "operator" },
    ...tenants.map((t) => ({
      group: "Tenants",
      name: t.name,
      sub: `${t.unit}${t.status === "suspended" ? " · suspended" : ""}`,
      email: t.email,
      password: DEMO_PASSWORD,
      role: "tenant" as const,
    })),
  ];

  return <LoginForm accounts={accounts} />;
}
