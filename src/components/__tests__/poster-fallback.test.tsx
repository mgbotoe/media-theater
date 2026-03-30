// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PosterFallback } from "@/components/media/poster-fallback";

afterEach(cleanup);

describe("PosterFallback", () => {
	it("renders the title text", () => {
		render(<PosterFallback title="Fight Club" />);
		expect(screen.getByText("Fight Club")).toBeDefined();
	});

	it("renders with custom className", () => {
		const { container } = render(<PosterFallback title="Test" className="custom-class" />);
		expect(container.firstElementChild?.className).toContain("custom-class");
	});

	it("maintains aspect ratio class", () => {
		const { container } = render(<PosterFallback title="Test" />);
		expect(container.firstElementChild?.className).toContain("aspect-[2/3]");
	});

	it("renders a long title without breaking", () => {
		const longTitle = "The Lord of the Rings: The Return of the King Extended Edition";
		render(<PosterFallback title={longTitle} />);
		expect(screen.getByText(longTitle)).toBeDefined();
	});
});
