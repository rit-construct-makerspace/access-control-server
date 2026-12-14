/** Longest preferred name a user may set */
export const MAX_PREFERRED_NAME_LENGTH = 50;

/** Trims a submitted preferred name; empty means "none". Returns an error message if it is too long. */
export function normalizePreferredName(input: string | null | undefined): { ok: true, value: string | null } | { ok: false, message: string } {
  const value = (input ?? "").trim().replace(/\s+/g, " ");
  if (value.length > MAX_PREFERRED_NAME_LENGTH) {
    return { ok: false, message: `Preferred name must be at most ${MAX_PREFERRED_NAME_LENGTH} characters` };
  }
  return { ok: true, value: value === "" ? null : value };
}

/** The name to show for a user: their preferred name, else the SSO first name */
export function displayFirstName(user: { firstName: string, preferredName?: string | null }): string {
  const preferred = (user.preferredName ?? "").trim();
  return preferred === "" ? user.firstName : preferred;
}
