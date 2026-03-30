import { expect, test } from "@playwright/test";

test.describe("Responsive Design", () => {
	test("desktop layout shows horizontal nav", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/");
		// Desktop nav should be visible
		const nav = page.locator("nav").first();
		await expect(nav).toBeVisible();
	});

	test("mobile layout shows bottom nav", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await page.goto("/");
		// Mobile bottom nav is the last nav element
		const mobileNav = page.locator("nav").last();
		await expect(mobileNav).toBeVisible();
	});

	test("search page is usable on mobile", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await page.goto("/search");
		const input = page.locator('input[type="text"], input[type="search"]');
		await expect(input).toBeVisible();
		// Input should be full width on mobile
		const box = await input.boundingBox();
		expect(box?.width).toBeGreaterThan(250);
	});

	test("homepage content is visible on tablet", async ({ page }) => {
		await page.setViewportSize({ width: 768, height: 1024 });
		await page.goto("/");
		const headers = page.locator("h2");
		await expect(headers.first()).toBeVisible({ timeout: 15_000 });
	});
});
