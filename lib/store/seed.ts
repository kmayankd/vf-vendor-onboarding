import type { Rfp, User, Vendor } from "@/lib/types";
import { now } from "@/lib/clock";

// Pure data builder — no store interaction here, so lib/store/index.ts can call
// this from inside createStore() without a circular import back into itself.
//
// Seed counts per the plan (Decision #21/#13): exactly 1 each of System Admin,
// Procurement Manager, Finance Manager, HR Manager, Legal Manager, and 2 each of
// HR Officer / Legal Officer — the second officer per team is what makes
// round-robin assignment (PR7) and delegate-to-another-officer (PR13) demoable.
export function buildSeedUsers(): User[] {
  const createdAt = now();
  const base = (partial: Omit<User, "active" | "createdAt">): User => ({
    ...partial,
    active: true,
    createdAt,
  });

  const hrManager = base({
    id: "user-hr-manager",
    name: "Elena Ruiz",
    email: "elena.ruiz@vf.internal",
    username: "elena.hrmanager",
    role: "HR_MANAGER",
  });
  const legalManager = base({
    id: "user-legal-manager",
    name: "Daniel Osei",
    email: "daniel.osei@vf.internal",
    username: "daniel.legalmanager",
    role: "LEGAL_MANAGER",
  });

  return [
    base({
      id: "user-admin",
      name: "Ava Chen",
      email: "ava.chen@vf.internal",
      username: "ava.admin",
      role: "SYSTEM_ADMIN",
    }),
    base({
      id: "user-procurement-manager",
      name: "Priya Kapoor",
      email: "priya.kapoor@vf.internal",
      username: "priya.procurement",
      role: "PROCUREMENT_MANAGER",
    }),
    base({
      id: "user-finance-manager",
      name: "Marcus Webb",
      email: "marcus.webb@vf.internal",
      username: "marcus.finance",
      role: "FINANCE_MANAGER",
    }),
    hrManager,
    base({
      id: "user-hr-officer-1",
      name: "Tom Baxter",
      email: "tom.baxter@vf.internal",
      username: "tom.hrofficer",
      role: "HR_OFFICER",
      managerId: hrManager.id,
    }),
    base({
      id: "user-hr-officer-2",
      name: "Nadia Farouk",
      email: "nadia.farouk@vf.internal",
      username: "nadia.hrofficer",
      role: "HR_OFFICER",
      managerId: hrManager.id,
    }),
    legalManager,
    base({
      id: "user-legal-officer-1",
      name: "Grace Lin",
      email: "grace.lin@vf.internal",
      username: "grace.legalofficer",
      role: "LEGAL_OFFICER",
      managerId: legalManager.id,
    }),
    base({
      id: "user-legal-officer-2",
      name: "Victor Amaro",
      email: "victor.amaro@vf.internal",
      username: "victor.legalofficer",
      role: "LEGAL_OFFICER",
      managerId: legalManager.id,
    }),
  ];
}

export function buildSeedVendors(): Vendor[] {
  const createdAt = now();
  return [
    {
      id: "vendor-acme-logistics",
      name: "Acme Logistics",
      contactEmail: "ops@acmelogistics.com",
      createdAt,
    },
    {
      id: "vendor-brightline-consulting",
      name: "Brightline Consulting",
      contactEmail: "hello@brightlineconsulting.com",
      createdAt,
    },
  ];
}

export function buildSeedRfps(): Rfp[] {
  const createdAt = now();
  return [
    {
      id: "rfp-2026-014",
      code: "RFP-2026-014",
      title: "Warehouse Automation Rollout",
      createdAt,
    },
    {
      id: "rfp-2026-021",
      code: "RFP-2026-021",
      title: "Marketing Analytics Platform",
      createdAt,
    },
    {
      id: "rfp-2026-030",
      code: "RFP-2026-030",
      title: "Facilities Maintenance Contract",
      createdAt,
    },
  ];
}
