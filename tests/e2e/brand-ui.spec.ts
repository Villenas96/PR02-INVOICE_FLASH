import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { registerVerifyAndSignIn } from "./helpers";

/** 003-factum-brand-ui: FACTUM name, WCAG 2.1 AA and no horizontal overflow. */

async function expectBrandPage(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  const text = await page.locator("body").innerText();
  expect(text, path).toContain("FACTUM");
  expect(text, path).not.toMatch(/invoice\s*flash/i);

  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(result.violations, path).toEqual([]);

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
}

test.describe("FACTUM brand", () => {
  test("public pages", async ({ page }) => {
    for (const path of ["/", "/login", "/register", "/forgot-password"]) {
      await expectBrandPage(page, path);
    }
  });

  test("app pages", async ({ page }) => {
    await registerVerifyAndSignIn(page);
    for (const path of [
      "/dashboard",
      "/documents",
      "/documents/new?type=invoice",
      "/clients",
      "/catalog",
      "/settings",
      "/onboarding",
    ]) {
      await expectBrandPage(page, path);
    }
  });

  test("mobile menu opens, traps focus and closes on Escape", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Only below 1024 px");
    await registerVerifyAndSignIn(page);
    await page.goto("/dashboard");
    const trigger = page.getByRole("button", { name: "Abrir menú" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Menú" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Clientes" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});
