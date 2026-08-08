import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/store/index";
import { ROLE_HOME_ROUTE } from "@/lib/auth/rbac";
import { markSellerLoggedIn } from "@/lib/domain/onboarding";
import type { User } from "@/lib/types";

// Two separate cookies (Decision #19) so an internal-role session and a seller
// session can both be held at once across browser tabs.
const DEMO_USER_COOKIE = "vf_demo_user_id";
const SELLER_USER_COOKIE = "vf_seller_user_id";

// Read-only — safe to call from Server Components (layouts, pages). Not a Server
// Action itself; only the mutating functions below need that.
export async function getCurrentUser(): Promise<User | undefined> {
  const cookieStore = await cookies();
  const id = cookieStore.get(DEMO_USER_COOKIE)?.value;
  if (!id) return undefined;
  return getUser(id);
}

export async function getCurrentSeller(): Promise<User | undefined> {
  const cookieStore = await cookies();
  const id = cookieStore.get(SELLER_USER_COOKIE)?.value;
  if (!id) return undefined;
  return getUser(id);
}

export async function setDemoUser(userId: string): Promise<void> {
  "use server";
  const cookieStore = await cookies();
  cookieStore.set(DEMO_USER_COOKIE, userId);
}

export async function setSellerUser(userId: string): Promise<void> {
  "use server";
  const cookieStore = await cookies();
  cookieStore.set(SELLER_USER_COOKIE, userId);
}

export async function clearSession(): Promise<void> {
  "use server";
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_USER_COOKIE);
}

export async function clearSellerSession(): Promise<void> {
  "use server";
  const cookieStore = await cookies();
  cookieStore.delete(SELLER_USER_COOKIE);
}

// Composite actions bound to a specific "Log in as" button on the /login and
// /seller/login role-switchers — set the cookie, then land on that role's home.
export async function loginAsInternalUser(userId: string): Promise<void> {
  "use server";
  const user = getUser(userId);
  if (!user) throw new Error(`Unknown user: ${userId}`);
  const cookieStore = await cookies();
  cookieStore.set(DEMO_USER_COOKIE, userId);
  redirect(ROLE_HOME_ROUTE[user.role]);
}

export async function loginAsSeller(userId: string): Promise<void> {
  "use server";
  const user = getUser(userId);
  if (!user) throw new Error(`Unknown user: ${userId}`);
  const cookieStore = await cookies();
  cookieStore.set(SELLER_USER_COOKIE, userId);
  markSellerLoggedIn(userId);
  redirect(ROLE_HOME_ROUTE.SELLER);
}

export async function logoutInternalUser(): Promise<void> {
  "use server";
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_USER_COOKIE);
  redirect("/login");
}

export async function logoutSeller(): Promise<void> {
  "use server";
  const cookieStore = await cookies();
  cookieStore.delete(SELLER_USER_COOKIE);
  redirect("/seller/login");
}
