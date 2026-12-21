import * as fs from "node:fs";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type FileChangeEvent, FileWatcher } from "./file-watcher.js";

/** Debounce delay short enough to keep test runs fast */
const TEST_DEBOUNCE_DELAY = 50;

/** Milliseconds to wait when asserting that no events arrive */
const QUIET_WINDOW = 100;

/** Milliseconds to let fs.watch handles arm on the event loop before writes land */
const ARM_DELAY = 100;

/** Polling interval in milliseconds when waiting for expected events */
const POLL_INTERVAL = 25;

/** Total budget in milliseconds when waiting for expected events */
const POLL_DEADLINE = 2000;

/** fs reports file creation as either "rename" or "change" depending on the platform */
const CREATION_EVENT_TYPES = ["rename", "change"];

/** A rapid write burst can surface as rename plus change before debouncing collapses it */
const MAX_BURST_EVENTS = 2;

/** Lets fs.watch handles arm on the event loop so later writes are observed */
const armWatchers = async (): Promise<void> => {
	await new Promise((resolve) => setTimeout(resolve, ARM_DELAY));
};

/** Waits for the watcher to emit the expected number of events, polling until a deadline */
const waitForEvents = async (events: FileChangeEvent[], count: number): Promise<void> => {
	const deadline = Date.now() + POLL_DEADLINE;
	while (events.length < count && Date.now() < deadline) {
		await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
	}
};

/** Waits through a quiet window in which no events should arrive */
const settle = async (): Promise<void> => {
	await new Promise((resolve) => setTimeout(resolve, QUIET_WINDOW));
};

/** Collects the file change events a watcher emits into an array */
const collectEvents = (watcher: FileWatcher): FileChangeEvent[] => {
	const events: FileChangeEvent[] = [];
	watcher.on("fileChanged", (event: FileChangeEvent) => {
		events.push(event);
	});
	return events;
};

describe("FileWatcher", () => {
	let tempDir: string;
	let watcher: FileWatcher;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(process.cwd(), "tmp", "file-watcher-test-"));
		watcher = new FileWatcher(tempDir, TEST_DEBOUNCE_DELAY);
	});

	afterEach(() => {
		watcher.stop();
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	it("detects TypeScript file changes", async () => {
		const events = collectEvents(watcher);

		watcher.start();
		await armWatchers();

		const testFile = path.join(tempDir, "test.ts");
		fs.writeFileSync(testFile, "console.log('test');");

		await waitForEvents(events, 1);

		expect(events).toHaveLength(1);
		expect(events[0].filePath).toBe(testFile);
		expect(CREATION_EVENT_TYPES).toContain(events[0].eventType);
	});

	it("ignores non-TypeScript files", async () => {
		const events = collectEvents(watcher);

		watcher.start();
		await armWatchers();

		const testFile = path.join(tempDir, "test.js");
		fs.writeFileSync(testFile, "console.log('test');");

		await settle();

		expect(events).toHaveLength(0);
	});

	it("debounces multiple rapid changes", async () => {
		const events = collectEvents(watcher);

		watcher.start();
		await armWatchers();

		const testFile = path.join(tempDir, "test.ts");
		fs.writeFileSync(testFile, "console.log('test1');");
		fs.writeFileSync(testFile, "console.log('test2');");
		fs.writeFileSync(testFile, "console.log('test3');");

		await waitForEvents(events, 1);
		await settle();

		expect(events.length).toBeGreaterThanOrEqual(1);
		expect(events.length).toBeLessThanOrEqual(MAX_BURST_EVENTS);
	});

	it("watches subdirectories recursively", async () => {
		const events = collectEvents(watcher);

		const subDir = path.join(tempDir, "subdir");
		fs.mkdirSync(subDir);

		watcher.start();
		await armWatchers();

		const testFile = path.join(subDir, "nested.ts");
		fs.writeFileSync(testFile, "console.log('nested');");

		await waitForEvents(events, 1);

		expect(events).toHaveLength(1);
		expect(events[0].filePath).toBe(testFile);
	});

	it("handles start/stop correctly", () => {
		expect(() => watcher.start()).not.toThrow();
		expect(() => watcher.stop()).not.toThrow();
		expect(() => watcher.stop()).not.toThrow();
	});

	it("cleans up resources on stop", async () => {
		const events = collectEvents(watcher);

		watcher.start();
		watcher.stop();

		const testFile = path.join(tempDir, "after-stop.ts");
		fs.writeFileSync(testFile, "console.log('should not trigger');");

		await settle();

		expect(events).toHaveLength(0);
	});
});
