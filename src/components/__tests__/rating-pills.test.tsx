// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RatingPills } from "@/components/media/rating-badge";
import type { Rating } from "@/types/media";

beforeEach(() => {
	// Mock matchMedia for IntersectionObserver-based animations
	Object.defineProperty(window, "matchMedia", {
		writable: true,
		value: vi.fn().mockImplementation((query: string) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(),
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn(),
		})),
	});
	// Mock IntersectionObserver as a class
	global.IntersectionObserver = class {
		observe() {}
		unobserve() {}
		disconnect() {}
	} as unknown as typeof IntersectionObserver;
});

afterEach(cleanup);

const mockRatings: Rating[] = [
	{ source: "imdb", value: 8.8, score: 88, votes: 1000 },
	{ source: "tomatoes", value: 96, score: 96, votes: 500 },
	{ source: "metacritic", value: 84, score: 84, votes: 200 },
	{ source: "letterboxd", value: 4.2, score: 84, votes: 300 },
];

describe("RatingPills", () => {
	it("renders pills for default sources (imdb, tomatoes, metacritic)", () => {
		render(<RatingPills ratings={mockRatings} />);
		expect(screen.getByText("8.8")).toBeDefined();
		expect(screen.getByText("96%")).toBeDefined();
		expect(screen.getByText("84%")).toBeDefined();
	});

	it("filters to specified sources only", () => {
		render(<RatingPills ratings={mockRatings} sources={["imdb"]} />);
		expect(screen.getByText("8.8")).toBeDefined();
		expect(screen.queryByText("96%")).toBeNull();
	});

	it("returns null when no valid ratings", () => {
		const { container } = render(
			<RatingPills ratings={[{ source: "imdb", value: null, score: null, votes: 0 }]} />,
		);
		expect(container.innerHTML).toBe("");
	});

	it("returns null for empty ratings array", () => {
		const { container } = render(<RatingPills ratings={[]} />);
		expect(container.innerHTML).toBe("");
	});

	it("filters out zero-value ratings", () => {
		const ratings: Rating[] = [
			{ source: "imdb", value: 0, score: 0, votes: 0 },
			{ source: "tomatoes", value: 85, score: 85, votes: 100 },
		];
		render(<RatingPills ratings={ratings} />);
		expect(screen.queryByText("0.0")).toBeNull();
		expect(screen.getByText("85%")).toBeDefined();
	});

	it("shows fresh tomato icon for RT >= 60", () => {
		render(
			<RatingPills
				ratings={[{ source: "tomatoes", value: 75, score: 75, votes: 100 }]}
				sources={["tomatoes"]}
			/>,
		);
		expect(screen.getByText("🍅")).toBeDefined();
	});

	it("shows rotten icon for RT < 60", () => {
		render(
			<RatingPills
				ratings={[{ source: "tomatoes", value: 40, score: 40, votes: 100 }]}
				sources={["tomatoes"]}
			/>,
		);
		expect(screen.getByText("🤢")).toBeDefined();
	});

	it("shows IMDb star icon", () => {
		render(
			<RatingPills
				ratings={[{ source: "imdb", value: 7.5, score: 75, votes: 100 }]}
				sources={["imdb"]}
			/>,
		);
		expect(screen.getByText("⭐")).toBeDefined();
	});

	it("renders compact variant by default", () => {
		const { container } = render(
			<RatingPills ratings={[{ source: "imdb", value: 8.0, score: 80, votes: 100 }]} />,
		);
		const wrapper = container.firstElementChild;
		expect(wrapper?.className).toContain("gap-2");
	});

	it("renders detail variant with larger gaps", () => {
		const { container } = render(
			<RatingPills
				ratings={[{ source: "imdb", value: 8.0, score: 80, votes: 100 }]}
				variant="detail"
			/>,
		);
		const wrapper = container.firstElementChild;
		expect(wrapper?.className).toContain("gap-2.5");
	});

	it("shows abbreviated 'RT' label in compact mode", () => {
		render(
			<RatingPills
				ratings={[{ source: "tomatoes", value: 90, score: 90, votes: 100 }]}
				sources={["tomatoes"]}
			/>,
		);
		expect(screen.getByText("RT")).toBeDefined();
	});
});
