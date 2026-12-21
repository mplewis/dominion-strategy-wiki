import { EventEmitter } from "node:events";
import * as fs from "node:fs";
import * as path from "node:path";
import { log } from "../../../logging.js";

/** Describes a single watched-file change event */
export interface FileChangeEvent {
	/** Absolute path of the changed file */
	filePath: string;
	/** Raw watcher event type */
	eventType: "change" | "rename";
	/** When the event was observed */
	timestamp: Date;
}

/**
 * Watches a directory tree for TypeScript file changes, debouncing
 * per-file bursts of events before emitting "fileChanged".
 */
export class FileWatcher extends EventEmitter {
	private watchedDirectory: string;
	private watchers: Map<string, fs.FSWatcher> = new Map();
	private debounceTimers: Map<string, NodeJS.Timeout> = new Map();
	private debounceDelay: number;
	private isWatching = false;

	/** Creates a watcher for a directory tree with per-file event debouncing */
	constructor(directory: string, debounceDelay = 200) {
		super();
		this.watchedDirectory = path.resolve(directory);
		this.debounceDelay = debounceDelay;
	}

	/** Starts watching the directory tree; no-op when already watching */
	public start(): void {
		if (this.isWatching) {
			log.warn("FileWatcher is already watching");
			return;
		}

		log.info({ watchedDirectory: this.watchedDirectory }, "Starting file watcher");
		this.isWatching = true;
		this.watchDirectoryRecursive(this.watchedDirectory);
	}

	/** Stops watching and cancels pending debounce timers; no-op when not watching */
	public stop(): void {
		if (!this.isWatching) {
			return;
		}

		log.info("Stopping file watcher");
		this.isWatching = false;

		for (const timer of this.debounceTimers.values()) {
			clearTimeout(timer);
		}
		this.debounceTimers.clear();

		for (const watcher of this.watchers.values()) {
			watcher.close();
		}
		this.watchers.clear();
	}

	/** Recursively installs a directory watcher on the tree rooted at the given directory */
	private watchDirectoryRecursive(directory: string): void {
		try {
			const stats = fs.statSync(directory);
			if (!stats.isDirectory()) {
				return;
			}

			const watcher = fs.watch(directory, (eventType, filename) => {
				if (!filename) return;

				const fullPath = path.join(directory, filename);
				this.handleFileEvent(fullPath, eventType as "change" | "rename");
			});

			this.watchers.set(directory, watcher);

			const entries = fs.readdirSync(directory, { withFileTypes: true });
			for (const entry of entries) {
				if (entry.isDirectory()) {
					const subdirectory = path.join(directory, entry.name);
					this.watchDirectoryRecursive(subdirectory);
				}
			}
		} catch (error) {
			log.error({ directory, error: error.message }, "Error watching directory");
		}
	}

	/** Debounces a watched TypeScript file event, emitting "fileChanged" once the burst settles */
	private handleFileEvent(filePath: string, eventType: "change" | "rename"): void {
		if (!filePath.endsWith(".ts")) {
			return;
		}

		const existingTimer = this.debounceTimers.get(filePath);
		if (existingTimer) {
			clearTimeout(existingTimer);
		}

		const timer = setTimeout(() => {
			this.debounceTimers.delete(filePath);

			const event: FileChangeEvent = {
				filePath,
				eventType,
				timestamp: new Date(),
			};

			log.info(
				{
					filePath: path.relative(this.watchedDirectory, filePath),
					eventType,
				},
				"File changed",
			);
			this.emit("fileChanged", event);
		}, this.debounceDelay);

		this.debounceTimers.set(filePath, timer);
	}
}

/** Creates a FileWatcher for a directory tree */
export function createFileWatcher(directory: string, debounceDelay?: number): FileWatcher {
	return new FileWatcher(directory, debounceDelay);
}
