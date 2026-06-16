import { NextRequest, NextResponse } from "next/server";
import { findUser } from "@/data/users";
import { homePathForRole } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/constants";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  const user = findUser(email ?? "", password ?? "");
  if (!user) {
    return NextResponse.json({ ok: false, error: "Invalid credentials" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, redirect: homePathForRole(user.role) });
  res.cookies.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
