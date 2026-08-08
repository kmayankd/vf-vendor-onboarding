import { getCurrentUser } from "@/lib/auth/session";

export default async function HrQueueStub() {
  const user = await getCurrentUser();
  return (
    <main className="p-xl">
      <p className="text-body-md font-body-md text-on-surface-variant">
        Signed in as {user?.role}: {user?.name}. HR queue lands in PR8/PR10.
      </p>
    </main>
  );
}
