import { expect, test } from "@playwright/test";

test.describe("Search Page", () => {
	test("loads search page", async ({ page }) => {
		await page.goto("/search");
		await expect(page).toHaveTitle(/Search/);
	});

	test("has a search input", async ({ page }) => {
		await page.goto("/search");
		const input = page.locator('input[type="text"], input[type="search"]');
		await expect(input).toBeVisible();
	});

	test("shows results when searching", async ({ page }) => {
		await page.goto("/search");
		const input = page.locator('input[type="text"], input[type="search"]');
		await input.fill("Inception");
		// Wait for debounce + API response
		const results = page.locator("img[alt]");
		await expect(results.first()).toBeVisible({ timeout: 10_000 });
	});

	test("filter buttons are present", async ({ page }) => {
		await page.goto("/search");
		// Type filter buttons (All, Movies, TV)
		const buttons = page.locator("button");
		const count = await buttons.count();
		expect(count).toBeGreaterThanOrEqual(2);
	});
});
