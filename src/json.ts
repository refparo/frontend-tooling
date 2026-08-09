/** Pure JSON helpers for editing the target project's files. */

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  ) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const aEntries = Object.entries(aRecord);
  const bEntries = Object.entries(bRecord);
  if (aEntries.length !== bEntries.length) return false;
  return aEntries.every(([key, value]) => deepEqual(value, bRecord[key]));
}

/**
 * Copy entries from `additions` into `target` only when absent; returns the
 * added keys.
 */
export function addMissing(
  target: Record<string, string | undefined>,
  additions: Record<string, string | undefined>,
): string[] {
  const added: string[] = [];
  for (const [key, value] of Object.entries(additions)) {
    if (value === undefined) continue;
    if (!(key in target)) {
      target[key] = value;
      added.push(key);
    }
  }
  return added;
}

/** Set every entry from `updates` on `target`, overriding existing values. */
export function setAll(
  target: Record<string, string | undefined>,
  updates: Record<string, string | undefined>,
): { added: string[]; updated: string[] } {
  const added: string[] = [];
  const updated: string[] = [];
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) continue;
    if (key in target) {
      if (target[key] !== value) {
        target[key] = value;
        updated.push(key);
      }
    } else {
      target[key] = value;
      added.push(key);
    }
  }
  return { added, updated };
}
