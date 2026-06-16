import { User } from "@/lib/types";
import { DEMO_PASSWORD } from "@/lib/constants";
import { tenants } from "./tenants";

const tenantUsers: User[] = tenants.map((t) => ({
  id: `user-${t.id}`,
  email: t.email,
  password: DEMO_PASSWORD,
  name: t.name,
  role: "tenant" as const,
  tenantId: t.id,
  phone: t.phone,
}));

export const users: User[] = [
  {
    id: "user-owner",
    email: "owner@solarledger.test",
    password: DEMO_PASSWORD,
    name: "Patience Mutasa",
    role: "owner",
    phone: "+263 77 200 0000",
  },
  {
    id: "user-operator",
    email: "ops@solarledger.test",
    password: DEMO_PASSWORD,
    name: "Solar Ledger Ops",
    role: "operator",
    phone: "+263 77 300 0000",
  },
  ...tenantUsers,
];

export function findUser(email: string, password: string): User | undefined {
  const e = email.trim().toLowerCase();
  return users.find((u) => u.email.toLowerCase() === e && u.password === password);
}

export function getUser(id: string): User | undefined {
  return users.find((u) => u.id === id);
}
