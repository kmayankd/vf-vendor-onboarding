import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { InternalSidebar } from "@/components/layout/InternalSidebar";
import { InternalTopNav } from "@/components/layout/InternalTopNav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);
  return (
    <>
      <InternalSidebar role={user.role} />
      <div className="ml-sidebar_width min-h-screen">
        <InternalTopNav user={user} />
        {children}
      </div>
    </>
  );
}
