/**
 * bootstrapAdmin.ts
 * Lets a fresh deployment get its first admin: any user whose username is listed in
 * INITIAL_ADMIN_USERNAMES (comma separated) is granted admin when they log in.
 */

import {
  getUserByRitUsername,
  setUserAdmin,
} from "./database/repositories/Users/UserRepository.js";
import { createUnassocaitedAuditLog } from "./database/repositories/AuditLogs/AuditLogRepository.js";

export function getInitialAdminUsernames(): string[] {
  return (process.env.INITIAL_ADMIN_USERNAMES ?? "")
    .split(",")
    .map((u) => u.trim().replace(/^["']+|["']+$/g, "").trim().toLowerCase())
    .filter((u) => u.length > 0);
}

/**
 * Promotes the user to admin if their username is in INITIAL_ADMIN_USERNAMES.
 * Never throws, so it can't break login.
 */
export async function promoteIfInitialAdmin(username: string): Promise<void> {
  try {
    const admins = getInitialAdminUsernames();
    if (admins.length === 0 || !admins.includes(username.toLowerCase())) return;

    const user = await getUserByRitUsername(username);
    if (!user || user.admin) return;

    await setUserAdmin(user.id, true);
    console.log(`Granted admin to '${username}' via INITIAL_ADMIN_USERNAMES`);
    await createUnassocaitedAuditLog(
      "{user} was granted ADMIN access by the INITIAL_ADMIN_USERNAMES setting",
      "admin",
      { id: user.id, label: `${user.firstName} ${user.lastName}` } as any
    );
  } catch (e) {
    console.error("Failed to apply INITIAL_ADMIN_USERNAMES", e);
  }
}
