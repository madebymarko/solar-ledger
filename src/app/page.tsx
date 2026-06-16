import { redirect } from "next/navigation";
import { getSessionUser, homePathForRole } from "@/lib/session";

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect(homePathForRole(user.role));
  redirect("/login");
}
