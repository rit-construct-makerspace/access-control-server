export const DEFAULT_ORIGIN = { from: "/", label: "Homepage" };

// Page titles end with " | Site Name"; keep only the page part.
export function stripSiteName(title: string): string {
  const i = title.lastIndexOf(" | ");
  return (i >= 0 ? title.slice(0, i) : title).trim();
}

export function originState(location: { pathname: string; search: string }) {
  return { from: location.pathname + location.search, fromTitle: stripSiteName(document.title) };
}

export function readOrigin(state: unknown): { from: string; label: string } {
  const s = state as { from?: string; fromTitle?: string } | null;
  if (!s?.from) return DEFAULT_ORIGIN;
  return { from: s.from, label: s.fromTitle || DEFAULT_ORIGIN.label };
}
