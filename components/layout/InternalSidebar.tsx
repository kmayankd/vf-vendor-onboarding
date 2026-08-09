import Link from "next/link";
import type { Role } from "@/lib/types";

interface NavItem {
  href: string;
  icon: string;
  label: string;
}

// Grows PR by PR as each role's real routes land — deliberately sparse for now
// rather than linking to pages that don't exist yet.
const NAV_ITEMS_BY_ROLE: Partial<Record<Role, NavItem[]>> = {
  SYSTEM_ADMIN: [
    { href: "/admin", icon: "dashboard", label: "Dashboard" },
    { href: "/admin/users", icon: "group", label: "Users" },
    { href: "/admin/cud-requests", icon: "rule", label: "CUD Requests" },
    { href: "/admin/escalations", icon: "report", label: "Escalations" },
    { href: "/admin/audit-log", icon: "history", label: "Audit Log" },
  ],
  PROCUREMENT_MANAGER: [
    { href: "/procurement/approvals", icon: "fact_check", label: "Approvals" },
    { href: "/procurement/rfps", icon: "request_quote", label: "Active RFPs" },
    { href: "/procurement/escalations", icon: "report", label: "Escalations" },
    { href: "/procurement/requests/new", icon: "add_circle", label: "New Request" },
  ],
  FINANCE_MANAGER: [
    { href: "/finance/rfps", icon: "request_quote", label: "RFP Tracker" },
    { href: "/finance/requests/new", icon: "add_circle", label: "New Request" },
  ],
  HR_OFFICER: [{ href: "/hr/queue", icon: "queue", label: "Queue" }],
  HR_MANAGER: [
    { href: "/hr/queue", icon: "queue", label: "Queue" },
    { href: "/hr/cud-requests", icon: "rule", label: "CUD Requests" },
  ],
  LEGAL_OFFICER: [{ href: "/legal/queue", icon: "queue", label: "Queue" }],
  LEGAL_MANAGER: [
    { href: "/legal/queue", icon: "queue", label: "Queue" },
    { href: "/legal/cud-requests", icon: "rule", label: "CUD Requests" },
  ],
};

export function InternalSidebar({ role }: { role: Role }) {
  const items = NAV_ITEMS_BY_ROLE[role] ?? [];

  return (
    <nav className="w-sidebar_width h-screen fixed left-0 top-0 bg-inverse-surface border-r border-outline-variant flex flex-col py-lg z-50">
      <div className="px-md mb-lg">
        <h2 className="text-h2 font-h2 text-surface-bright">VendorFlow</h2>
        <p className="text-label-md font-label-md text-surface-variant">Internal Portal</p>
      </div>
      <ul className="flex flex-col gap-sm flex-grow">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex items-center gap-md px-md py-sm text-surface-variant hover:text-surface-bright hover:bg-on-surface-variant/20 transition-colors"
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="text-label-md font-label-md">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
