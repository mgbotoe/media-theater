import { expect, test } from "@playwright/test";

test.describe("Navigation", () => {
	test("navigates to search from mobile nav", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await page.goto("/");
		// Mobile bottom nav — last nav element contains icon links
		const mobileNav = page.locator("nav").last();
		await mobileNav.locator('a[href="/search"]').click();
		await expect(page).toHaveURL(/\/search/);
	});

	test("navigates to mood page", async ({ page }) => {
		await page.goto("/mood");
		await expect(page).toHaveTitle(/Mood|CineVault/);
		// Mood page should have mood buttons
		const main = page.locator("main");
		await expect(main).toBeVisible();
	});

	test("navigates to stats page", async ({ page }) => {
		await page.goto("/stats");
		await expect(page).toHaveTitle(/Stats|CineVault/);
	});

	test("navigates to settings page", async ({ page }) => {
		await page.goto("/settings");
		await expect(page).toHaveTitle(/Settings|CineVault/);
	});

	test("navigates to platforms page", async ({ page }) => {
		await page.goto("/platforms");
		await expect(page).toHaveTitle(/Platforms|CineVault/);
	});

	test("title detail page loads for a known movie", async ({ page }) => {
		await page.goto("/title/movie-550");
		// Should show Fight Club or a title page structure
		const main = page.locator("main");
		await expect(main).toBeVisible();
		// Title page should have the movie title somewhere
		await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 15_000 });
	});

	test("404-like behavior for invalid title slug", async ({ page }) => {
		const response = await page.goto("/title/invalid-slug");
		// Should either show error page or redirect, not crash
		expect(response?.status()).toBeLessThan(500);
	});

	test("person page loads", async ({ page }) => {
		// Brad Pitt's TMDB ID
		await page.goto("/person/287");
		const main = page.locator("main");
		await expect(main).toBeVisible();
	});
});
