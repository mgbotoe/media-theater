import { expect, test } from "@playwright/test";

test.describe("Homepage", () => {
	test("loads and shows CineVault title", async ({ page }) => {
		await page.goto("/");
		await expect(page).toHaveTitle(/CineVault/);
	});

	test("renders navigation bar", async ({ page }) => {
		await page.goto("/");
		// Desktop nav (first of two — desktop top + mobile bottom)
		const nav = page.locator("nav").first();
		await expect(nav).toBeVisible();
	});

	test("renders hero banner section", async ({ page }) => {
		await page.goto("/");
		// Hero banner should load with a backdrop image or skeleton
		const main = page.locator("main");
		await expect(main).toBeVisible();
	});

	test("renders content rows with section headers", async ({ page }) => {
		await page.goto("/");
		// Homepage has multiple section headers (Trending, Now Playing, etc.)
		const headers = page.locator("h2");
		await expect(headers.first()).toBeVisible({ timeout: 15_000 });
		const count = await headers.count();
		expect(count).toBeGreaterThanOrEqual(3);
	});

	test("renders mobile navigation", async ({ page }) => {
		// Set mobile viewport
		await page.setViewportSize({ width: 375, height: 812 });
		await page.goto("/");
		// Mobile nav at bottom
		const mobileNav = page.locator("nav").last();
		await expect(mobileNav).toBeVisible();
	});

	test("poster cards are rendered in rows", async ({ page }) => {
		await page.goto("/");
		// Wait for poster images to load (TMDB images)
		const images = page.locator("img[alt]");
		await expect(images.first()).toBeVisible({ timeout: 15_000 });
	});
});
