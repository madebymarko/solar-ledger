import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./constants";
import { readSession } from "./session-token";
import { getUser } from "@/data/users";
import { Role, User } from "./types";

export function homePathForRole(role: Role): string {
  switch (role) {
    case "owner":
      return "/owner";
    case "operator":
      return "/operator";
    case "tenant":
      return "/tenant";
  }
}

export async function getSessionUser(): Promise<User | null> {
  const store = await cookies();
  const id = readSession(store.get(SESSION_COOKIE)?.value);
  if (!id) return null;
  return getUser(id) ?? null;
}

// Require any authenticated user; otherwise bounce to login.
export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

// Require a specific role; wrong roles are sent to their own home (RBAC).
export async function requireRole(role: Role): Promise<User> {
  const user = await requireUser();
  if (user.role !== role) redirect(homePathForRole(user.role));
  return user;
}

// Resolve the Tenant record for the logged-in tenant user (scoped data only).
export async function requireTenant() {
  const user = await requireRole("tenant");
  const { getTenant } = await import("@/data/tenants");
  const tenant = user.tenantId ? getTenant(user.tenantId) : undefined;
  if (!tenant) redirect("/login");
  return { user, tenant };
}
