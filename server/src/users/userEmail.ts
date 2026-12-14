/** Domain assumed for users that have no stored email and a bare (non email) username */
export const LEGACY_EMAIL_DOMAIN = "rit.edu";

/** Trims an organization email, returning null when it is not a usable address (must contain an @) */
export function normalizeOrganizationEmail(email: string): string | null {
  const trimmed = email.trim();
  const at = trimmed.indexOf("@");
  return at > 0 && at < trimmed.length - 1 ? trimmed : null;
}

/** The address to contact a user at, lowercased because external services match emails case-sensitively. Prefers the stored email, falling back to the legacy guess from the username */
export function getUserEmail(user: { email?: string | null; username?: string | null }): string {
  const stored = user.email?.trim();
  if (stored) return stored.toLowerCase();
  const username = user.username ?? "";
  return (username.includes("@") ? username : `${username}@${LEGACY_EMAIL_DOMAIN}`).toLowerCase();
}
