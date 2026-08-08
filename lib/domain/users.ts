import {
  deleteUserRecord,
  findUserByEmailOrUsername,
  getUser,
  listOnboardingRequests,
  listUsers,
  nextId,
  saveUser,
} from "@/lib/store/index";
import { now } from "@/lib/clock";
import type { Role, User } from "@/lib/types";

export interface UserInput {
  name: string;
  email: string;
  username: string;
  role: Role;
  managerId?: string;
}

export function createUser(
  input: UserInput,
): { user?: User; error?: string } {
  if (findUserByEmailOrUsername(input.email, input.username)) {
    return { error: "A user with this email or username already exists." };
  }
  const user: User = {
    id: nextId("user"),
    name: input.name,
    email: input.email,
    username: input.username,
    role: input.role,
    managerId: input.managerId,
    active: true,
    createdAt: now(),
  };
  saveUser(user);
  return { user };
}

// Role is immutable after creation (Decision #25) — deliberately not accepted here.
export interface UserUpdateInput {
  name?: string;
  email?: string;
  username?: string;
  managerId?: string;
}

export function updateUser(
  id: string,
  patch: UserUpdateInput,
): { user?: User; error?: string } {
  const user = getUser(id);
  if (!user) return { error: "User not found." };

  if (patch.email !== undefined || patch.username !== undefined) {
    const candidateEmail = patch.email ?? user.email;
    const candidateUsername = patch.username ?? user.username;
    const conflict = findUserByEmailOrUsername(candidateEmail, candidateUsername);
    if (conflict && conflict.id !== id) {
      return { error: "A user with this email or username already exists." };
    }
  }

  if (patch.name !== undefined) user.name = patch.name;
  if (patch.email !== undefined) user.email = patch.email;
  if (patch.username !== undefined) user.username = patch.username;
  if (patch.managerId !== undefined) user.managerId = patch.managerId;
  saveUser(user);
  return { user };
}

export interface UserDependents {
  reportingOfficers: User[];
  activeRequestCount: number;
}

export function getUserDependents(id: string): UserDependents {
  const reportingOfficers = listUsers().filter(
    (u) => u.managerId === id && u.active,
  );
  // TODO(PR6): once lib/domain/onboarding.ts's isActiveStatus exists, filter this
  // to only requests in a non-terminal state (Decision #21 says "active" involvement
  // specifically) instead of counting every request the user was ever involved in.
  const activeRequestCount = listOnboardingRequests().filter(
    (r) =>
      r.createdByUserId === id ||
      r.procurementDecidedByUserId === id ||
      r.sellerUserId === id ||
      r.hrTeam.currentOwnerId === id ||
      r.legalTeam.currentOwnerId === id,
  ).length;
  return { reportingOfficers, activeRequestCount };
}

// Decision #21 — Admin's delete action is blocked (not cascaded) when the target
// has reporting officers or active onboarding-request involvement.
export function deleteUser(id: string): { success: boolean; error?: string } {
  const user = getUser(id);
  if (!user) return { success: false, error: "User not found." };

  const { reportingOfficers, activeRequestCount } = getUserDependents(id);
  if (reportingOfficers.length > 0) {
    return {
      success: false,
      error: `Cannot delete: ${reportingOfficers.length} officer(s) report to this user. Reassign them first.`,
    };
  }
  if (activeRequestCount > 0) {
    return {
      success: false,
      error: `Cannot delete: this user has active involvement in ${activeRequestCount} onboarding request(s).`,
    };
  }

  deleteUserRecord(id);
  return { success: true };
}
