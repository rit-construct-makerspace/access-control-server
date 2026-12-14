/**
 * loginRegistration.ts
 * Shared by every auth provider: turns a successful login into a user row, creating the account
 * or claiming an unclaimed one, and sending the welcome email either way.
 */

import {
  claimUser,
  createUser,
  getUserByEmail,
  getUserByUsername,
  updateUserEmail,
} from "../database/repositories/Users/UserRepository.js";
import { UserRow } from "../database/knex/tables.js";
import { send_welcome_email } from "../integrations/email/email.js";
import { getUserEmail } from "./userEmail.js";

/**
 * @returns the user, and whether this login created or claimed the account (so name and email are already current)
 */
export async function registerLogin(profile: {
  firstName: string;
  lastName: string;
  username: string;
  email?: string | null;
}): Promise<{ user: UserRow; isNew: boolean }> {
  let user = await getUserByUsername(profile.username);

  // Accounts made ahead of time only know the email, so match them by it
  if (!user && profile.email) {
    const byEmail = await getUserByEmail(profile.email);
    if (byEmail && !byEmail.claimed) user = byEmail;
  }

  if (user && user.claimed) {
    if (profile.email && user.email !== profile.email) {
      await updateUserEmail(user.id, profile.email);
      user = { ...user, email: profile.email };
    }
    return { user, isNew: false };
  }

  user = user ? await claimUser(user.id, profile) : await createUser({ ...profile, email: profile.email ?? undefined });

  // Not awaited: a mail failure must never block login
  void send_welcome_email(getUserEmail(user), user.firstName);
  return { user, isNew: true };
}
