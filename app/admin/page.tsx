import { getCurrentUser } from "@/lib/auth/session";

export default async function AdminHome() {
  const user = await getCurrentUser();
  return (
    <main className="p-xl">
      <p className="text-body-md font-body-md text-on-surface-variant">
        Signed in as {user?.role}: {user?.name}. Admin dashboard lands in PR4.
      </p>
    </main>
  );
}
