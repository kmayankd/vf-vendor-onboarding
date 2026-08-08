import { redirect } from "next/navigation";
import { getCurrentSeller, getCurrentUser } from "@/lib/auth/session";
import { ROLE_HOME_ROUTE } from "@/lib/auth/rbac";

export default async function RootPage() {
  const user = await getCurrentUser();
  if (user) redirect(ROLE_HOME_ROUTE[user.role]);

  const seller = await getCurrentSeller();
  if (seller) redirect(ROLE_HOME_ROUTE.SELLER);

  redirect("/login");
}
