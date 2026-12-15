import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { BRAND_CSS_VARS, BRAND_TOKENS, contrastRatio } from "@/lib/brand";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

function rootVars(source: string): Record<string, string> {
  const root = /:root\s*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? "";
  const vars: Record<string, string> = {};
  for (const m of root.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    vars[m[1]] = m[2].trim();
  }
  return vars;
}

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#252A34", "#F5F3EE")).toBeGreaterThan(12.9);
  });

  it("rejects malformed colours", () => {
    expect(() => contrastRatio("teal", "#FFFFFF")).toThrow();
  });
});

describe("brand tokens (WCAG 2.1 AA)", () => {
  it.each(BRAND_TOKENS.textPairs)(
    "text pair $name ≥ 4.5:1 (3:1 large)",
    (pair) => {
      const min = pair.large ? 3 : 4.5;
      expect(contrastRatio(pair.fg, pair.bg)).toBeGreaterThanOrEqual(min);
    },
  );

  it.each(BRAND_TOKENS.controlPairs)("control pair $name ≥ 3:1", (pair) => {
    expect(contrastRatio(pair.fg, pair.bg)).toBeGreaterThanOrEqual(3);
  });

  it("never uses the turquoise fill as text on a light background", () => {
    const primary = BRAND_CSS_VARS["--primary"].toLowerCase();
    for (const pair of BRAND_TOKENS.textPairs) {
      expect(pair.fg.toLowerCase()).not.toBe(primary);
    }
  });
});

describe("globals.css", () => {
  const vars = rootVars(css);

  it("declares every brand token with the same value", () => {
    for (const [name, value] of Object.entries(BRAND_CSS_VARS)) {
      expect(vars[name]?.toUpperCase(), name).toBe(value.toUpperCase());
    }
  });

  it("has no dark theme block", () => {
    expect(css).not.toMatch(/^\.dark\s*\{/m);
  });
});
