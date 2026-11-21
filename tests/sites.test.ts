import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { loadSites, resolveSiteOrUrl } from "../src/sites.js";

const TEST_SITES_PATH = "test-sites.json";

afterEach(() => {
  if (existsSync(TEST_SITES_PATH)) unlinkSync(TEST_SITES_PATH);
});

describe("loadSites", () => {
  it("parses a valid sites file", () => {
    writeFileSync(TEST_SITES_PATH, JSON.stringify([{ name: "a", url: "https://a.com" }]));
    expect(loadSites(TEST_SITES_PATH)).toEqual([{ name: "a", url: "https://a.com" }]);
  });

  it("rejects a non-array file", () => {
    writeFileSync(TEST_SITES_PATH, JSON.stringify({ name: "a" }));
    expect(() => loadSites(TEST_SITES_PATH)).toThrow(/must contain a JSON array/);
  });
});

describe("resolveSiteOrUrl", () => {
  it("resolves a configured site name", () => {
    writeFileSync(TEST_SITES_PATH, JSON.stringify([{ name: "client-a", url: "https://client-a.example" }]));
    expect(resolveSiteOrUrl("client-a", TEST_SITES_PATH)).toEqual({
      name: "client-a",
      url: "https://client-a.example",
    });
  });

  it("prefers a configured name over URL-guessing when the name looks like a domain", () => {
    writeFileSync(TEST_SITES_PATH, JSON.stringify([{ name: "client-a.com", url: "https://www.client-a.com/home" }]));
    expect(resolveSiteOrUrl("client-a.com", TEST_SITES_PATH).url).toBe("https://www.client-a.com/home");
  });

  it("keeps a full http(s) URL as-is", () => {
    expect(resolveSiteOrUrl("http://example.com/page", TEST_SITES_PATH)).toEqual({
      name: "http://example.com/page",
      url: "http://example.com/page",
    });
  });

  it("adds https:// to a bare domain", () => {
    expect(resolveSiteOrUrl("www.example.com", TEST_SITES_PATH)).toEqual({
      name: "www.example.com",
      url: "https://www.example.com",
    });
  });

  it("works with no sites file at all", () => {
    expect(existsSync(TEST_SITES_PATH)).toBe(false);
    expect(resolveSiteOrUrl("example.com", TEST_SITES_PATH).url).toBe("https://example.com");
  });

  it("throws for an unknown name that is not a URL", () => {
    expect(() => resolveSiteOrUrl("client-b", TEST_SITES_PATH)).toThrow(/not a configured site name/);
  });

  it("still surfaces a malformed sites file instead of ignoring it", () => {
    writeFileSync(TEST_SITES_PATH, "{ not json");
    expect(() => resolveSiteOrUrl("example.com", TEST_SITES_PATH)).toThrow();
  });
});
