import { num, type Row } from "./audit-data.js";
import type { ThirdPartyImpact } from "./types.js";

// Maps the raw items of Lighthouse's third-parties-insight audit to the top `limit` origins by
// main-thread time. Lighthouse 13 already sorts these the same way, but the sort is repeated here
// so the diagnosis (which blames the first entry) never depends on upstream ordering.
export function toThirdPartyImpacts(items: Row[], limit = 5): ThirdPartyImpact[] {
  return items
    .map((item) => ({
      entity: typeof item.entity === "string" ? item.entity : String(item.entity),
      blockingMs: num(item.mainThreadTime),
      transferBytes: num(item.transferSize),
    }))
    .sort((a, b) => b.blockingMs - a.blockingMs || b.transferBytes - a.transferBytes)
    .slice(0, limit);
}
