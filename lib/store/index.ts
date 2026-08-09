import type {
  AuditLogEntry,
  CUDRequest,
  DocumentRecord,
  NeedsInfoQuery,
  Notification,
  OnboardingRequest,
  Rfp,
  User,
  Vendor,
} from "@/lib/types";
import { buildSeedRfps, buildSeedUsers, buildSeedVendors } from "@/lib/store/seed";

// Module-level singleton, cached on globalThis so Next's dev-mode HMR doesn't
// silently reset it on every hot reload.
export interface VfStore {
  users: Map<string, User>;
  vendors: Map<string, Vendor>;
  rfps: Map<string, Rfp>;
  onboardingRequests: Map<string, OnboardingRequest>;
  needsInfoQueries: Map<string, NeedsInfoQuery>;
  documents: Map<string, DocumentRecord>;
  cudRequests: Map<string, CUDRequest>;
  notifications: Map<string, Notification>;
  auditLog: Map<string, AuditLogEntry>;
  nextId: number;
  // Round-robin cursors for officer auto-assignment (Decision #13).
  roundRobinCounters: { HR: number; LEGAL: number };
}

function createStore(): VfStore {
  const store: VfStore = {
    users: new Map(),
    vendors: new Map(),
    rfps: new Map(),
    onboardingRequests: new Map(),
    needsInfoQueries: new Map(),
    documents: new Map(),
    cudRequests: new Map(),
    notifications: new Map(),
    auditLog: new Map(),
    nextId: 1,
    roundRobinCounters: { HR: 0, LEGAL: 0 },
  };
  for (const user of buildSeedUsers()) store.users.set(user.id, user);
  for (const vendor of buildSeedVendors()) store.vendors.set(vendor.id, vendor);
  for (const rfp of buildSeedRfps()) store.rfps.set(rfp.id, rfp);

  // PR1 verification: confirm exact seed counts on every fresh store creation.
  console.log(
    `[vf-store] seeded ${store.users.size} users ` +
      `(${Array.from(store.users.values())
        .map((u) => `${u.role}:${u.name}`)
        .join(", ")}), ` +
      `${store.vendors.size} vendors, ${store.rfps.size} RFPs`,
  );

  return store;
}

declare global {
  var __vfStore: VfStore | undefined;
}

export const store: VfStore =
  globalThis.__vfStore ?? (globalThis.__vfStore = createStore());

// Simple incrementing id generator, prefixed by entity kind for readability
// while debugging (e.g. "user_7", "req_12"). Fine for a single-process prototype.
export function nextId(prefix: string): string {
  return `${prefix}_${store.nextId++}`;
}

// --- Users -----------------------------------------------------------------

export function getUser(id: string): User | undefined {
  return store.users.get(id);
}

export function listUsers(): User[] {
  return Array.from(store.users.values());
}

export function listUsersByRole(role: User["role"]): User[] {
  return listUsers().filter((u) => u.role === role && u.active);
}

export function findUserByUsername(username: string): User | undefined {
  const target = username.trim().toLowerCase();
  return listUsers().find((u) => u.username.trim().toLowerCase() === target);
}

export function findUserByEmailOrUsername(
  email: string,
  username: string,
): User | undefined {
  const emailLower = email.trim().toLowerCase();
  const usernameLower = username.trim().toLowerCase();
  return listUsers().find(
    (u) =>
      u.email.trim().toLowerCase() === emailLower ||
      u.username.trim().toLowerCase() === usernameLower,
  );
}

export function saveUser(user: User): User {
  store.users.set(user.id, user);
  return user;
}

export function deleteUserRecord(id: string): void {
  store.users.delete(id);
}

// Decision #13 — round-robin auto-assign; Decision #23 — undefined (no active
// officers) is the caller's cue to fall back straight to the manager.
export function nextRoundRobinOfficer(team: "HR" | "LEGAL"): User | undefined {
  const officers = listUsersByRole(team === "HR" ? "HR_OFFICER" : "LEGAL_OFFICER");
  if (officers.length === 0) return undefined;
  const idx = store.roundRobinCounters[team] % officers.length;
  store.roundRobinCounters[team] += 1;
  return officers[idx];
}

// --- Vendors -----------------------------------------------------------------

export function getVendor(id: string): Vendor | undefined {
  return store.vendors.get(id);
}

export function listVendors(): Vendor[] {
  return Array.from(store.vendors.values());
}

export function findVendorByName(name: string): Vendor | undefined {
  const target = name.trim().toLowerCase();
  return Array.from(store.vendors.values()).find(
    (v) => v.name.trim().toLowerCase() === target,
  );
}

export function findVendorByContactEmail(email: string): Vendor | undefined {
  const target = email.trim().toLowerCase();
  return Array.from(store.vendors.values()).find(
    (v) => v.contactEmail.trim().toLowerCase() === target,
  );
}

export function saveVendor(vendor: Vendor): Vendor {
  store.vendors.set(vendor.id, vendor);
  return vendor;
}

// --- RFPs --------------------------------------------------------------------

export function getRfp(id: string): Rfp | undefined {
  return store.rfps.get(id);
}

export function listRfps(): Rfp[] {
  return Array.from(store.rfps.values());
}

export function findRfpByCode(code: string): Rfp | undefined {
  const target = code.trim().toLowerCase();
  return Array.from(store.rfps.values()).find(
    (r) => r.code.trim().toLowerCase() === target,
  );
}

export function saveRfp(rfp: Rfp): Rfp {
  store.rfps.set(rfp.id, rfp);
  return rfp;
}

// --- Onboarding requests -------------------------------------------------------

export function getOnboardingRequest(
  id: string,
): OnboardingRequest | undefined {
  return store.onboardingRequests.get(id);
}

export function listOnboardingRequests(): OnboardingRequest[] {
  return Array.from(store.onboardingRequests.values());
}

export function saveOnboardingRequest(
  request: OnboardingRequest,
): OnboardingRequest {
  store.onboardingRequests.set(request.id, request);
  return request;
}

// --- Needs-info queries --------------------------------------------------------

export function getNeedsInfoQuery(id: string): NeedsInfoQuery | undefined {
  return store.needsInfoQueries.get(id);
}

export function listNeedsInfoQueriesForRequest(
  requestId: string,
): NeedsInfoQuery[] {
  return Array.from(store.needsInfoQueries.values()).filter(
    (q) => q.onboardingRequestId === requestId,
  );
}

export function listOpenNeedsInfoQueries(): NeedsInfoQuery[] {
  return Array.from(store.needsInfoQueries.values()).filter(
    (q) => q.status !== "RESOLVED",
  );
}

export function saveNeedsInfoQuery(query: NeedsInfoQuery): NeedsInfoQuery {
  store.needsInfoQueries.set(query.id, query);
  return query;
}

// --- Documents ------------------------------------------------------------------

export function listDocumentsForRequest(
  requestId: string,
  section?: DocumentRecord["section"],
): DocumentRecord[] {
  return Array.from(store.documents.values()).filter(
    (d) =>
      d.onboardingRequestId === requestId &&
      (section === undefined || d.section === section),
  );
}

export function saveDocumentRecord(doc: DocumentRecord): DocumentRecord {
  store.documents.set(doc.id, doc);
  return doc;
}

// --- CUD requests ------------------------------------------------------------------

export function getCUDRequest(id: string): CUDRequest | undefined {
  return store.cudRequests.get(id);
}

export function listCUDRequests(): CUDRequest[] {
  return Array.from(store.cudRequests.values());
}

export function saveCUDRequest(request: CUDRequest): CUDRequest {
  store.cudRequests.set(request.id, request);
  return request;
}

// --- Notifications ------------------------------------------------------------------

export function listNotificationsForUser(userId: string): Notification[] {
  return Array.from(store.notifications.values())
    .filter((n) => n.recipientUserId === userId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function saveNotification(notification: Notification): Notification {
  store.notifications.set(notification.id, notification);
  return notification;
}

// --- Audit log ------------------------------------------------------------------

export function listAuditLog(): AuditLogEntry[] {
  return Array.from(store.auditLog.values()).sort((a, b) => b.at - a.at);
}

export function saveAuditLogEntry(entry: AuditLogEntry): AuditLogEntry {
  store.auditLog.set(entry.id, entry);
  return entry;
}
