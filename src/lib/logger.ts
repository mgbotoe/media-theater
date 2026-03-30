type LogLevel = "info" | "warn" | "error";

interface LogEntry {
	level: LogLevel;
	message: string;
	route?: string;
	method?: string;
	status?: number;
	durationMs?: number;
	ip?: string;
	error?: string;
	[key: string]: unknown;
}

function formatEntry(entry: LogEntry): string {
	const ts = new Date().toISOString();
	const { level, message, ...rest } = entry;
	const extras = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : "";
	return `[${ts}] ${level.toUpperCase()} ${message}${extras}`;
}

export const logger = {
	info(message: string, meta?: Omit<LogEntry, "level" | "message">) {
		console.log(formatEntry({ level: "info", message, ...meta }));
	},
	warn(message: string, meta?: Omit<LogEntry, "level" | "message">) {
		console.warn(formatEntry({ level: "warn", message, ...meta }));
	},
	error(message: string, meta?: Omit<LogEntry, "level" | "message">) {
		console.error(formatEntry({ level: "error", message, ...meta }));
	},
};

/** Measure and log an API route handler */
export async function withLogging<T>(
	route: string,
	method: string,
	ip: string,
	fn: () => Promise<T>,
): Promise<T> {
	const start = Date.now();
	try {
		const result = await fn();
		const durationMs = Date.now() - start;
		logger.info("API request", { route, method, durationMs, ip });
		return result;
	} catch (err) {
		const durationMs = Date.now() - start;
		logger.error("API request failed", {
			route,
			method,
			durationMs,
			ip,
			error: err instanceof Error ? err.message : String(err),
		});
		throw err;
	}
}
