import { nextId, saveAuditLogEntry } from "@/lib/store/index";
import { now } from "@/lib/clock";
import type { Role } from "@/lib/types";

export function logAudit(entry: {
  entityType: string;
  entityId: string;
  action: string;
  actorUserId?: string;
  actorRole?: Role;
  details?: Record<string, unknown>;
}): void {
  saveAuditLogEntry({
    id: nextId("audit"),
    entityType: entry.entityType,
    entityId: entry.entityId,
    action: entry.action,
    actorUserId: entry.actorUserId,
    actorRole: entry.actorRole,
    at: now(),
    details: entry.details,
  });
}
