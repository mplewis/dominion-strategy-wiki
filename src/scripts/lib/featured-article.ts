import * as fs from "node:fs";
import * as path from "node:path";

/** Most recent feature date per article, keyed by normalized name as YYYY-MM-DD */
export type LastFeaturedDates = Map<string, string>;

/** Date formats accepted on featured list rows, normalized to dashed ISO form */
const DATE_PATTERN = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/;

/** Minimum number of candidates, so a small pool cannot ping-pong */
const MIN_POOL_SIZE = 4;

/** Divisor turning the available pool into the candidate quarter */
const POOL_FRACTION = 4;

/** Record the most recent feature date per article from the list page content */
export function parseLastFeaturedDates(content: string): LastFeaturedDates {
	const dates: LastFeaturedDates = new Map();

	for (const line of content.split("\n")) {
		const date = parseRowDate(line);
		if (date === null) continue;
		for (const name of extractArticleNames(line)) {
			const key = normalizeArticleName(name);
			if (key === "") continue;
			const prior = dates.get(key);
			if (prior === undefined || date > prior) dates.set(key, date);
		}
	}

	return dates;
}

/** Pull the first date on a row, normalized to YYYY-MM-DD, or null when absent */
function parseRowDate(line: string): string | null {
	const match = DATE_PATTERN.exec(line);
	if (match === null) return null;
	const [, year, month, day] = match;
	return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** Pull article names out of one line, from component templates and plain wiki links */
function extractArticleNames(line: string): string[] {
	const names: string[] = [];

	const templateRegex = /\{\{(?:Card|Event|Project|Landmark|Set)\|([^}]+)\}\}/g;
	let match = templateRegex.exec(line);
	while (match !== null) {
		names.push(match[1]);
		match = templateRegex.exec(line);
	}

	const linkRegex = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
	match = linkRegex.exec(line);
	while (match !== null) {
		if (!match[1].includes(":")) names.push(match[1]);
		match = linkRegex.exec(line);
	}

	return names;
}

/** Get available articles from the directory */
export function getAvailableArticles(articlesDir: string): string[] {
	const files = fs.readdirSync(articlesDir);
	return files
		.filter((file: string) => file.endsWith(".wiki"))
		.map((file: string) => file.replace(".wiki", "").replace(/_/g, " "));
}

/** Normalize article name for comparison */
export function normalizeArticleName(name: string): string {
	return name
		.replace(/[^A-Za-z0-9]/g, "")
		.toLowerCase()
		.trim();
}

/** Pick the next featured article: never-featured first, else a rank-weighted pick from the oldest quarter */
export function selectNextFeaturedArticle(available: string[], lastFeatured: LastFeaturedDates): string {
	if (available.length === 0) throw new Error("No available articles found");

	const dated = available.map((article) => ({
		article,
		date: lastFeatured.get(normalizeArticleName(article)),
	}));

	const neverFeatured = dated.filter((entry) => entry.date === undefined).map((entry) => entry.article);
	if (neverFeatured.length > 0) return pickUniform(neverFeatured);

	return pickFromOldestQuarter(dated as { article: string; date: string }[]);
}

/** Rank-weighted pick from the oldest quarter of dated articles, never the most recent pick */
function pickFromOldestQuarter(dated: { article: string; date: string }[]): string {
	shuffle(dated);
	dated.sort((a, b) => (a.date < b.date ? -1 : 1));

	const pool = dated.slice(0, candidatePoolSize(dated.length));
	const weights = pool.map((_, index) => pool.length - index);

	let roll = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
	for (let index = 0; index < pool.length; index++) {
		roll -= weights[index];
		if (roll < 0) return pool[index].article;
	}
	return pool[pool.length - 1].article;
}

/** Candidate count: a quarter of the pool, floored at the minimum, never covering the newest article alone */
function candidatePoolSize(count: number): number {
	const quarter = Math.ceil(count / POOL_FRACTION);
	return Math.max(1, Math.min(Math.max(MIN_POOL_SIZE, quarter), count - 1));
}

/** Uniform random pick from a list */
function pickUniform<T>(items: T[]): T {
	return items[Math.floor(Math.random() * items.length)];
}

/** In-place Fisher-Yates shuffle, giving tied dates a random order under the stable sort */
function shuffle<T>(items: T[]): void {
	for (let index = items.length - 1; index > 0; index--) {
		const swap = Math.floor(Math.random() * (index + 1));
		[items[index], items[swap]] = [items[swap], items[index]];
	}
}

/** Load article content from file */
export function loadArticleContent(articlesDir: string, articleName: string): string {
	const filename = `${articleName.replace(/ /g, "_")}.wiki`;
	const filepath = path.join(articlesDir, filename);

	if (!fs.existsSync(filepath)) {
		throw new Error(`Article file not found: ${filepath}`);
	}

	return fs.readFileSync(filepath, "utf8");
}

/** Get current date in YYYY-MM-DD format */
export function getCurrentDate(): string {
	return new Date().toISOString().split("T")[0];
}

/** Add new entry to the featured articles list */
export async function addToFeaturedArticlesList(
	currentContent: string,
	articleName: string,
	date: string,
	templateType: string,
): Promise<string> {
	const newEntry = `|{{${templateType}|${articleName}}} || ${date}`;

	const lines = currentContent.split("\n");
	const headerIndex = lines.findIndex((line) => line.includes("! Card !! Date Featured"));
	if (headerIndex === -1) {
		throw new Error("Could not find featured articles table structure");
	}

	let insertIndex = headerIndex + 1;
	while (insertIndex < lines.length && lines[insertIndex].trim() !== "|-") {
		insertIndex++;
	}

	if (insertIndex < lines.length && lines[insertIndex].trim() === "|-") {
		insertIndex++;
		lines.splice(insertIndex, 0, newEntry, "|-");
	} else {
		const tableCloseIndex = lines.findIndex((line, index) => index > headerIndex && line.trim() === "|}");
		if (tableCloseIndex !== -1) {
			lines.splice(tableCloseIndex, 0, "|-", newEntry);
		} else {
			lines.splice(headerIndex + 1, 0, "|-", newEntry);
		}
	}

	return lines.join("\n");
}
