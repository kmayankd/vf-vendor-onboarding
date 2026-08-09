import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findUserByUsername, getUser } from "@/lib/store/index";
import { ROLE_HOME_ROUTE } from "@/lib/auth/rbac";
import { markSellerLoggedIn } from "@/lib/domain/onboarding";
import type { User } from "@/lib/types";

// Two separate cookies (Decision #19) so an internal-role session and a seller
// session can both be held at once across browser tabs.
const DEMO_USER_COOKIE = "vf_demo_user_id";
const SELLER_USER_COOKIE = "vf_seller_user_id";

// Prototype-only: one shared password per side, not per-account. No real
// auth/hashing — this is still mock login, just gated by a password field now.
const INTERNAL_PASSWORD = "VMSpwd001";
const SELLER_PASSWORD = "VMSseller001";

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

function readCredentials(formData: FormData): { username: string; password: string } {
  return {
    username: String(formData.get("username") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

// Internal 7-role login — one shared password for the prototype, checked
// against the account's existing `username` field.
export async function loginWithCredentials(formData: FormData): Promise<void> {
  "use server";
  const { username, password } = readCredentials(formData);
  const user = username ? findUserByUsername(username) : undefined;

  if (!user || user.role === "SELLER" || password !== INTERNAL_PASSWORD) {
    redirect(`/login?error=${encodeURIComponent("Invalid username or password.")}`);
  }

  const cookieStore = await cookies();
  cookieStore.set(DEMO_USER_COOKIE, user.id);
  redirect(ROLE_HOME_ROUTE[user.role]);
}

// Seller login — separate password, separate cookie (Decision #19). Only
// works for a seller account that already exists (created when a buyer sends
// an invite, Decision #2) — no self-registration.
export async function loginSellerWithCredentials(formData: FormData): Promise<void> {
  "use server";
  const { username, password } = readCredentials(formData);
  const user = username ? findUserByUsername(username) : undefined;

  if (!user || user.role !== "SELLER" || password !== SELLER_PASSWORD) {
    redirect(`/seller/login?error=${encodeURIComponent("Invalid username or password.")}`);
  }

  const cookieStore = await cookies();
  cookieStore.set(SELLER_USER_COOKIE, user.id);
  markSellerLoggedIn(user.id);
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
