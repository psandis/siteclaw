import { describe, expect, it } from "vitest";
import { findSharedRenderBlockingResources } from "../src/correlate.js";
import type { Run } from "../src/types.js";

function makeRun(siteName: string, blockingUrls: string[]): Run {
  return {
    id: 0,
    siteName,
    url: `https://${siteName}.com`,
    timestamp: new Date().toISOString(),
    performanceScore: 50,
    device: "mobile",
    coreMetrics: { fcp: 0, lcp: 0, speedIndex: 0, tti: 0, tbt: 0, cls: 0 },
    renderBlockingResources: blockingUrls.map((url) => ({ url, wastedMs: 100 })),
    opportunities: [],
    diagnostics: {
      domElementCount: 0,
      totalRequests: 0,
      totalTransferBytes: 0,
      thirdParty: [],
      serverResponseTimeMs: 0,
      legacyJavascriptWastedBytes: 0,
      duplicatedJavascriptWastedBytes: 0,
      legacyHttpRequestCount: 0,
    },
    security: { onHttps: true, hasHsts: true, hasCspAgainstXss: true, deprecatedApiUsages: [] },
    note: null,
  };
}

describe("findSharedRenderBlockingResources", () => {
  it("finds a resource shared across two or more sites", () => {
    const runs = [
      makeRun("site-a", ["https://shared.com/lib.js"]),
      makeRun("site-b", ["https://shared.com/lib.js"]),
      makeRun("site-c", ["https://only-c.com/lib.js"]),
    ];

    const shared = findSharedRenderBlockingResources(runs);
    expect(shared.get("https://shared.com/lib.js")).toEqual(["site-a", "site-b"]);
    expect(shared.has("https://only-c.com/lib.js")).toBe(false);
  });

  it("returns an empty map when nothing is shared", () => {
    const runs = [makeRun("site-a", ["https://a.com/lib.js"]), makeRun("site-b", ["https://b.com/lib.js"])];
    expect(findSharedRenderBlockingResources(runs).size).toBe(0);
  });

  it("lists a site once even if its run reports the same resource twice", () => {
    const runs = [
      makeRun("site-a", ["https://shared.com/lib.js", "https://shared.com/lib.js"]),
      makeRun("site-b", ["https://shared.com/lib.js"]),
    ];
    expect(findSharedRenderBlockingResources(runs).get("https://shared.com/lib.js")).toEqual(["site-a", "site-b"]);
  });

  it("does not report a resource seen only on one site", () => {
    const runs = [makeRun("site-a", ["https://a.com/lib.js", "https://a.com/lib.js"])];
    expect(findSharedRenderBlockingResources(runs).size).toBe(0);
  });

  it("returns an empty map for no runs", () => {
    expect(findSharedRenderBlockingResources([]).size).toBe(0);
  });
});
