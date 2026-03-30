// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SectionHeader } from "@/components/media/section-header";

afterEach(cleanup);

describe("SectionHeader", () => {
	it("renders title text", () => {
		render(<SectionHeader title="Trending Now" />);
		expect(screen.getByText("Trending Now")).toBeDefined();
	});

	it("renders icon when provided", () => {
		render(<SectionHeader title="Action" icon="🔥" />);
		expect(screen.getByText("🔥")).toBeDefined();
	});

	it("does not render icon chip when no icon", () => {
		const { container } = render(<SectionHeader title="Test" />);
		const h2 = container.querySelector("h2");
		expect(h2?.querySelector("span")).toBeNull();
	});

	it("renders 'See all' link when seeAllHref provided", () => {
		render(<SectionHeader title="Trending" seeAllHref="/trending" />);
		const link = screen.getByText("See all →");
		expect(link).toBeDefined();
		expect(link.closest("a")?.getAttribute("href")).toBe("/trending");
	});

	it("does not render link when no seeAllHref", () => {
		render(<SectionHeader title="Test" />);
		expect(screen.queryByText("See all →")).toBeNull();
	});

	it("applies genre tint color to title", () => {
		render(<SectionHeader title="Drama" genreTint="rgba(255,0,0,0.8)" />);
		const h2 = screen.getByText("Drama").closest("h2");
		expect(h2?.style.color).toContain("rgba(255");
	});

	it("does not apply inline color when genreTint is null", () => {
		render(<SectionHeader title="Test" genreTint={null} />);
		const h2 = screen.getByText("Test").closest("h2");
		expect(h2?.style.color).toBe("");
	});
});
