/**
 * Pure ordering logic
 */

/**
 * Compute the full order of a set of items given a (possibly partial) requested order
 * Requested IDs come first in the order given; any remaining IDs keep their current relative order
 * @param currentIDs IDs of every item in the set, in their current order
 * @param requestedIDs IDs in the order they should now appear
 * @returns the complete new order
 * @throws Error on duplicate IDs or IDs not in the set
 */
export function computeNewOrder(currentIDs: number[], requestedIDs: number[]): number[] {
  const current = new Set(currentIDs);
  const seen = new Set<number>();
  for (const id of requestedIDs) {
    if (!current.has(id)) throw new Error(`Item ${id} cannot be reordered here`);
    if (seen.has(id)) throw new Error(`Item ${id} was listed more than once`);
    seen.add(id);
  }
  return [...requestedIDs, ...currentIDs.filter((id) => !seen.has(id))];
}
