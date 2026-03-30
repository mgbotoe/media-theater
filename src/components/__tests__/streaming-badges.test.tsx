// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StreamingBadges } from "@/components/media/streaming-badge";

afterEach(cleanup);

describe("StreamingBadges", () => {
	it("returns null for empty streams", () => {
		const { container } = render(<StreamingBadges streams={[]} />);
		expect(container.innerHTML).toBe("");
	});

	it("renders known streaming service with brand color", () => {
		render(<StreamingBadges streams={[{ id: 8, name: "Netflix" }]} />);
		const badge = screen.getByText("Netflix");
		expect(badge).toBeDefined();
		// Netflix brand color is #E50914
		expect(badge.closest("span")?.style.color).toBe("rgb(229, 9, 20)");
	});

	it("renders unknown service with fallback name", () => {
		render(<StreamingBadges streams={[{ id: 999, name: "SomeService" }]} />);
		expect(screen.getByText("SomeService")).toBeDefined();
	});

	it("renders color dot for known services", () => {
		const { container } = render(<StreamingBadges streams={[{ id: 8, name: "Netflix" }]} />);
		const dot = container.querySelector("span span.rounded-full");
		expect(dot).not.toBeNull();
	});

	it("renders multiple services", () => {
		render(
			<StreamingBadges
				streams={[
					{ id: 8, name: "Netflix" },
					{ id: 337, name: "Disney+" },
					{ id: 15, name: "Hulu" },
				]}
			/>,
		);
		expect(screen.getByText("Netflix")).toBeDefined();
		expect(screen.getByText("Disney+")).toBeDefined();
		expect(screen.getByText("Hulu")).toBeDefined();
	});
});
