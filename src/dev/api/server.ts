import { exec } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";

import { log } from "../../logging.js";
import { mountRoutes } from "./routes.js";
import cacheService from "./services/cache.js";
import { createFileWatcher, type FileChangeEvent } from "./services/file-watcher.js";
import { webSocketService } from "./services/websocket.js";

/** Current file path for ES modules */
const __filename = fileURLToPath(import.meta.url);

/** Directory containing this file */
const __dirname = path.dirname(__filename);

/** Root directory of the project */
const PROJECT_DIR = path.join(__dirname, "../../..");

/** Express application instance */
const app = express();

/** Port number for the server */
const PORT = process.env.PORT || 3001;

/** Promisified exec function for running shell commands */
const execAsync = promisify(exec);

/** Path to the UI source directory */
const UI_DIR = path.join(__dirname, "../ui");

/** Path to the UI build output directory */
const UI_DIST_DIR = path.join(UI_DIR, "dist");

/** Unique execution ID for detecting server restarts */
const EXEC_ID = randomUUID();

app.use(cors());
app.use(express.json());

/** Guards against overlapping rebuild runs */
let buildInProgress = false;

/** Broadcasts the start of a rebuild run to all connected clients */
function broadcastBuildStarted(event: FileChangeEvent, relativePath: string): void {
	webSocketService.broadcast({
		type: "buildStarted",
		payload: {
			filePath: relativePath,
			eventType: event.eventType,
			timestamp: event.timestamp.toISOString(),
		},
	});
}

/** Broadcasts the successful completion of a rebuild run */
function broadcastBuildComplete(event: FileChangeEvent, relativePath: string, duration: number): void {
	webSocketService.broadcast({
		type: "buildComplete",
		payload: {
			success: true,
			filePath: relativePath,
			eventType: event.eventType,
			timestamp: event.timestamp.toISOString(),
			buildDuration: duration,
		},
	});
}

/** Broadcasts the file change that triggered a completed rebuild */
function broadcastFileChanged(event: FileChangeEvent, relativePath: string): void {
	webSocketService.broadcast({
		type: "fileChanged",
		payload: {
			filePath: relativePath,
			eventType: event.eventType,
			timestamp: event.timestamp.toISOString(),
		},
	});
}

/** Broadcasts a failed rebuild with a pointer to the server logs */
function broadcastBuildError(event: FileChangeEvent, relativePath: string): void {
	webSocketService.broadcast({
		type: "buildError",
		payload: {
			success: false,
			error: "see console for details",
			filePath: relativePath,
			eventType: event.eventType,
			timestamp: event.timestamp.toISOString(),
		},
	});
}

/** Runs one rebuild of the wiki sources, broadcasting lifecycle events over WebSocket */
async function runBuild(event: FileChangeEvent, relativePath: string): Promise<void> {
	broadcastBuildStarted(event, relativePath);

	const startTime = Date.now();
	try {
		await execAsync("pnpm build", { cwd: PROJECT_DIR });
	} catch (error) {
		log.error({ error: error.message, stderr: error.stderr, stdout: error.stdout }, "Build failed");
		broadcastBuildError(event, relativePath);
		return;
	}

	const duration = Date.now() - startTime;
	log.info({ duration }, "Build completed successfully");
	broadcastBuildComplete(event, relativePath, duration);
	broadcastFileChanged(event, relativePath);
}

/** Rebuilds the common.js files on file change, skipping runs while another build is active */
async function rebuild(event: FileChangeEvent): Promise<void> {
	const relativePath = path.relative(PROJECT_DIR, event.filePath);
	log.info({ relativePath }, "Source file changed");

	if (buildInProgress) {
		log.info("Build already in progress, waiting...");
		return;
	}

	buildInProgress = true;
	try {
		log.info("Triggering rebuild due to source changes...");
		await runBuild(event, relativePath);
	} finally {
		buildInProgress = false;
	}
}

/** Builds the UI bundle in development mode for React DevTools and readable stack traces */
async function buildUi(): Promise<void> {
	await execAsync("pnpx vite build --mode development", { cwd: UI_DIR });
}

/** Registers the static file serving and fallback routes for the built UI */
function mountUiRoutes(): void {
	app.use(express.static(UI_DIST_DIR));
	app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
		log.error({ error: error.message }, "Unhandled error");
		res.status(500).json({
			success: false,
			error: "Internal server error",
		});
	});
	app.get("*", (_req: Request, res: Response) => {
		res.sendFile(path.join(UI_DIST_DIR, "index.html"));
	});
}

/** Initializes and starts the Express server with all routes and middleware */
async function startServer(): Promise<void> {
	await cacheService.init();

	const wikiDir = path.join(PROJECT_DIR, "src/wiki");
	const fileWatcher = createFileWatcher(wikiDir);
	fileWatcher.on("fileChanged", rebuild);
	fileWatcher.start();

	await buildUi();

	mountRoutes(app);
	mountUiRoutes();

	const server = createServer(app);
	webSocketService.init(server, EXEC_ID);
	server.listen(PORT, () => {
		log.info({ url: `http://localhost:${PORT}` }, "Card Sandbox started");
	});
}

startServer().catch((error) => log.error({ error: error.message }, "Failed to start server"));
