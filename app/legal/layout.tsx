import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { InternalSidebar } from "@/components/layout/InternalSidebar";
import { InternalTopNav } from "@/components/layout/InternalTopNav";

export default async function LegalLayout({ children }: LayoutProps<"/legal">) {
  const user = requireRole(await getCurrentUser(), ["LEGAL_OFFICER", "LEGAL_MANAGER"]);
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
