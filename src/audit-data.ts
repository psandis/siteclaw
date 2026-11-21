// Lighthouse types audit `details` as a broad union (table, opportunity, debugdata, ...) whose
// item rows are loosely typed. Instead of casting to `any`, values are read as `unknown` and
// narrowed here at runtime, so a shape change in a future Lighthouse version degrades to
// 0 / null / [] instead of crashing or silently passing through a wrong type.

export type Row = Record<string, unknown>;

// Reads one property from a value that may or may not be an object.
export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? (value as Row)[key] : undefined;
}

// The `items` array of an audit's details (table/opportunity audits), or [] if there is none.
export function itemsOf(details: unknown): Row[] {
  const items = field(details, "items");
  return Array.isArray(items) ? items.filter((item): item is Row => typeof item === "object" && item !== null) : [];
}

export function numOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function num(value: unknown): number {
  return numOrNull(value) ?? 0;
}
