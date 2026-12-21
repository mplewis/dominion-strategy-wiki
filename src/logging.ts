import * as pinoModule from "pino";

/**
 * The pino factory, read via .default so the module works under CommonJS
 * (compiled scripts), tsx, and vite/vitest interop alike.
 */
const pino = (pinoModule as unknown as { default: typeof pinoModule }).default;

/** Shared structured logger for all server-side code, with pretty console output */
export const log = pino({
	transport: {
		target: "pino-pretty",
		options: {
			colorize: true,
			translateTime: "HH:MM:ss",
			ignore: "pid,hostname",
		},
	},
});
