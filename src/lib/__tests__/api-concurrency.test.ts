import { beforeEach, describe, expect, it, vi } from "vitest";

// Reset module state between tests
let withConcurrencyLimit: typeof import("@/lib/api-concurrency").withConcurrencyLimit;

beforeEach(async () => {
	vi.resetModules();
	const mod = await import("@/lib/api-concurrency");
	withConcurrencyLimit = mod.withConcurrencyLimit;
});

describe("withConcurrencyLimit", () => {
	it("executes the function and returns its result", async () => {
		const result = await withConcurrencyLimit("tmdb", async () => 42);
		expect(result).toBe(42);
	});

	it("propagates errors from the wrapped function", async () => {
		await expect(
			withConcurrencyLimit("tmdb", async () => {
				throw new Error("boom");
			}),
		).rejects.toThrow("boom");
	});

	it("releases slot after error so subsequent calls succeed", async () => {
		await withConcurrencyLimit("mdblist", async () => {
			throw new Error("fail");
		}).catch(() => {});

		const result = await withConcurrencyLimit("mdblist", async () => "ok");
		expect(result).toBe("ok");
	});

	it("limits concurrent executions per provider", async () => {
		let running = 0;
		let maxRunning = 0;

		const tasks = Array.from({ length: 12 }, () =>
			withConcurrencyLimit("mdblist", async () => {
				running++;
				maxRunning = Math.max(maxRunning, running);
				await new Promise((r) => setTimeout(r, 10));
				running--;
			}),
		);

		await Promise.all(tasks);

		// mdblist max is 3
		expect(maxRunning).toBeLessThanOrEqual(3);
		expect(maxRunning).toBeGreaterThan(0);
	});

	it("isolates limits between providers", async () => {
		let tmdbRunning = 0;
		let mdblistRunning = 0;

		const tmdbTasks = Array.from({ length: 4 }, () =>
			withConcurrencyLimit("tmdb", async () => {
				tmdbRunning++;
				await new Promise((r) => setTimeout(r, 10));
				tmdbRunning--;
			}),
		);

		const mdblistTasks = Array.from({ length: 4 }, () =>
			withConcurrencyLimit("mdblist", async () => {
				mdblistRunning++;
				await new Promise((r) => setTimeout(r, 10));
				mdblistRunning--;
			}),
		);

		await Promise.all([...tmdbTasks, ...mdblistTasks]);

		// Both should have run — providers don't block each other
		expect(tmdbRunning).toBe(0);
		expect(mdblistRunning).toBe(0);
	});

	it("processes queued tasks in order", async () => {
		const order: number[] = [];

		// mdblist max 3, so tasks 4-6 will queue
		const tasks = Array.from({ length: 6 }, (_, i) =>
			withConcurrencyLimit("mdblist", async () => {
				order.push(i);
				await new Promise((r) => setTimeout(r, 5));
			}),
		);

		await Promise.all(tasks);

		expect(order).toEqual([0, 1, 2, 3, 4, 5]);
	});
});
