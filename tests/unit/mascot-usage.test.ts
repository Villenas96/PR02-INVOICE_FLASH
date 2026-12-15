import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Brand rule (FR-020): the mascot appears only in welcomes, first steps,
 * initial empty states and positive messages — never next to amounts, VAT,
 * overdue items or fiscal data. Any new use must be reviewed and added here.
 */
const ALLOWED = new Set([
  "src/components/brand/mascot.tsx",
  "src/components/onboarding/onboarding-wizard.tsx",
  "src/app/(app)/onboarding/page.tsx",
  "src/components/onboarding-banner.tsx",
  "src/components/empty-state.tsx",
  "src/app/page.tsx",
]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("mascot usage", () => {
  it("is only imported from the allow-listed screens", () => {
    const root = process.cwd();
    const offenders = walk(join(root, "src"))
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .map((f) => relative(root, f).replaceAll("\\", "/"))
      .filter((f) => !ALLOWED.has(f))
      .filter((f) => {
        const src = readFileSync(join(root, f), "utf8");
        return /brand\/mascot|factum-mascot/.test(src);
      });
    expect(offenders).toEqual([]);
  });
});
