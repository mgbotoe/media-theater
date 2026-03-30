// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RdToggle } from "@/components/media/rd-toggle";

afterEach(cleanup);

describe("RdToggle", () => {
	it("renders 'Streamable' text when not loading", () => {
		render(<RdToggle enabled={false} onToggle={() => {}} />);
		expect(screen.getByText("Streamable")).toBeDefined();
	});

	it("renders 'Checking...' when loading", () => {
		render(<RdToggle enabled={false} onToggle={() => {}} loading />);
		expect(screen.getByText("Checking...")).toBeDefined();
	});

	it("calls onToggle when clicked", () => {
		const onToggle = vi.fn();
		render(<RdToggle enabled={false} onToggle={onToggle} />);
		fireEvent.click(screen.getByRole("button"));
		expect(onToggle).toHaveBeenCalledOnce();
	});

	it("applies active styles when enabled", () => {
		render(<RdToggle enabled onToggle={() => {}} />);
		const button = screen.getByRole("button");
		expect(button.className).toContain("bg-accent-teal");
	});

	it("applies inactive styles when disabled", () => {
		render(<RdToggle enabled={false} onToggle={() => {}} />);
		const button = screen.getByRole("button");
		expect(button.className).toContain("bg-surface-raised");
	});
});
