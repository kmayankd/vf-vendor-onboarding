import Link from "next/link";
import { listUsers } from "@/lib/store/index";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import type { User } from "@/lib/types";

const ROLE_LABELS: Record<string, string> = {
  SYSTEM_ADMIN: "System Admin",
  PROCUREMENT_MANAGER: "Procurement Manager",
  FINANCE_MANAGER: "Finance Manager",
  HR_OFFICER: "HR Officer",
  HR_MANAGER: "HR Manager",
  LEGAL_OFFICER: "Legal Officer",
  LEGAL_MANAGER: "Legal Manager",
  SELLER: "Seller",
};

export default function AdminUsersPage() {
  const users = listUsers().filter((u) => u.role !== "SELLER");

  const columns: DataTableColumn<User>[] = [
    { key: "name", header: "Name", render: (u) => u.name },
    { key: "role", header: "Role", render: (u) => ROLE_LABELS[u.role] },
    { key: "email", header: "Email", render: (u) => u.email },
    { key: "username", header: "Username", render: (u) => u.username },
    {
      key: "manager",
      header: "Reports to",
      render: (u) =>
        u.managerId ? listUsers().find((m) => m.id === u.managerId)?.name ?? "—" : "—",
    },
    {
      key: "actions",
      header: "",
      render: (u) => (
        <Link href={`/admin/users/${u.id}`} className="text-primary hover:underline">
          Edit
        </Link>
      ),
    },
  ];

  return (
    <main className="p-xl flex flex-col gap-lg">
      <div className="flex items-center justify-between">
        <h1 className="text-h1 font-h1 text-on-surface">Users</h1>
        <Link href="/admin/users/new">
          <Button variant="primary">New user</Button>
        </Link>
      </div>
      <Card>
        <DataTable columns={columns} rows={users} rowKey={(u) => u.id} />
      </Card>
    </main>
  );
}
