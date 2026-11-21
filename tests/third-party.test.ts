import { describe, expect, it } from "vitest";
import { toThirdPartyImpacts } from "../src/third-party.js";

describe("toThirdPartyImpacts", () => {
  it("orders origins by main-thread time, highest first, regardless of input order", () => {
    const items = [
      { entity: "Small", mainThreadTime: 10, transferSize: 1000 },
      { entity: "Big", mainThreadTime: 500, transferSize: 10 },
      { entity: "Medium", mainThreadTime: 100, transferSize: 500 },
    ];
    expect(toThirdPartyImpacts(items).map((t) => t.entity)).toEqual(["Big", "Medium", "Small"]);
  });

  it("breaks main-thread ties by transfer size", () => {
    const items = [
      { entity: "Light", mainThreadTime: 50, transferSize: 100 },
      { entity: "Heavy", mainThreadTime: 50, transferSize: 9000 },
    ];
    expect(toThirdPartyImpacts(items).map((t) => t.entity)).toEqual(["Heavy", "Light"]);
  });

  it("keeps only the top five", () => {
    const items = Array.from({ length: 8 }, (_, i) => ({ entity: `e${i}`, mainThreadTime: i, transferSize: 0 }));
    expect(toThirdPartyImpacts(items).map((t) => t.entity)).toEqual(["e7", "e6", "e5", "e4", "e3"]);
  });

  it("defaults missing numbers to 0 and stringifies non-string entities", () => {
    expect(toThirdPartyImpacts([{ entity: 42 }])).toEqual([{ entity: "42", blockingMs: 0, transferBytes: 0 }]);
  });
});
