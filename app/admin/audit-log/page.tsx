import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listAuditLog, getUser } from "@/lib/store/index";
import { Card } from "@/components/ui/Card";

export default async function AdminAuditLogPage() {
  requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);
  const entries = listAuditLog().slice(0, 100);

  return (
    <main className="p-xl flex flex-col gap-lg">
      <h1 className="text-h1 font-h1 text-on-surface">Audit Log</h1>
      {entries.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            No audit entries yet.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-sm">
          {entries.map((entry) => {
            const actor = entry.actorUserId ? getUser(entry.actorUserId) : undefined;
            return (
              <Card key={entry.id} className="flex items-center justify-between">
                <div>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {entry.action} — {entry.entityType} {entry.entityId}
                  </p>
                  <p className="text-body-sm font-body-sm text-on-surface-variant">
                    {actor?.name ?? "system"}
                    {entry.details ? ` — ${JSON.stringify(entry.details)}` : ""}
                  </p>
                </div>
                <p className="text-label-md font-label-md text-outline">
                  {new Date(entry.at).toLocaleString()}
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
