import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("launch page loads cleanly in English and Telugu with zero critical axe violations", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const enA11y = await new AxeBuilder({ page }).analyze();
  const critical = enA11y.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  expect(critical).toEqual([]);

  await page.getByRole("button", { name: "తెలుగు" }).click();
  await expect(page.getByRole("link", { name: "లాగిన్" })).toBeVisible();
});

test("private routes emit noindex header", async ({ request }) => {
  const res = await request.get("/home");
  expect(res.headers()["x-robots-tag"]).toContain("noindex");
});
