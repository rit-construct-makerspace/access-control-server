export interface StaffAction {
  key: string;
  label: string;
}

// Staff bar links that can be hidden. Hiding only removes the link, the pages still work.
export const STAFF_ACTIONS: StaffAction[] = [
  { key: "trainings", label: "Trainings" },
  { key: "inventory", label: "Inventory" },
  { key: "tools", label: "Tools" },
  { key: "people", label: "People" },
  { key: "organizations", label: "Orgs" },
  { key: "history", label: "History" },
  { key: "maintenance", label: "Maintenance" },
  { key: "reservations", label: "Reservations" },
  { key: "shifts", label: "Shifts" },
  { key: "devices", label: "Devices" },
  { key: "currency", label: "Finances" }
];

export function parseHiddenActions(value: string | null | undefined): string[] {
  return (value ?? "").split(",").map((part) => part.trim()).filter((part) => part !== "");
}

export function serializeHiddenActions(keys: Iterable<string>): string {
  const selected = new Set(keys);
  return STAFF_ACTIONS.filter((action) => selected.has(action.key)).map((action) => action.key).join(",");
}

// Union of the site-wide and per-makerspace hidden lists
export function getHiddenActions(globalValue: string | null | undefined, makerspaceValue: string | null | undefined): Set<string> {
  return new Set([...parseHiddenActions(globalValue), ...parseHiddenActions(makerspaceValue)]);
}
