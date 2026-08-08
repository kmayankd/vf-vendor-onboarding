import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { InternalSidebar } from "@/components/layout/InternalSidebar";
import { InternalTopNav } from "@/components/layout/InternalTopNav";

export default async function HrLayout({ children }: LayoutProps<"/hr">) {
  // Both roles share the queue; officer-only vs manager-only routes (review vs
  // approve) get their own page-level sub-checks once those pages are built.
  const user = requireRole(await getCurrentUser(), ["HR_OFFICER", "HR_MANAGER"]);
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
