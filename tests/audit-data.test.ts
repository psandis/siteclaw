import { describe, expect, it } from "vitest";
import { field, itemsOf, num, numOrNull } from "../src/audit-data.js";

describe("field", () => {
  it("reads a property from an object and returns undefined for anything else", () => {
    expect(field({ a: 1 }, "a")).toBe(1);
    expect(field({ a: 1 }, "b")).toBeUndefined();
    expect(field(null, "a")).toBeUndefined();
    expect(field(undefined, "a")).toBeUndefined();
    expect(field("text", "length")).toBeUndefined();
  });
});

describe("itemsOf", () => {
  it("returns the object rows of details.items", () => {
    expect(itemsOf({ items: [{ url: "a" }, { url: "b" }] })).toEqual([{ url: "a" }, { url: "b" }]);
  });

  it("drops non-object rows", () => {
    expect(itemsOf({ items: [{ url: "a" }, null, "x", 3] })).toEqual([{ url: "a" }]);
  });

  it("returns [] when details or items are missing or not an array", () => {
    expect(itemsOf(undefined)).toEqual([]);
    expect(itemsOf({})).toEqual([]);
    expect(itemsOf({ items: "nope" })).toEqual([]);
  });
});

describe("numOrNull / num", () => {
  it("passes finite numbers through, including 0", () => {
    expect(numOrNull(0)).toBe(0);
    expect(numOrNull(12.5)).toBe(12.5);
    expect(num(0)).toBe(0);
  });

  it("rejects non-numbers and non-finite numbers", () => {
    expect(numOrNull(undefined)).toBeNull();
    expect(numOrNull("5")).toBeNull();
    expect(numOrNull(Number.NaN)).toBeNull();
    expect(numOrNull(Number.NEGATIVE_INFINITY)).toBeNull();
    expect(num(undefined)).toBe(0);
  });
});
