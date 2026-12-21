import * as fs from "node:fs";
import * as path from "node:path";

/** Extract featured article names from the list page content */
export function parseListOfFeaturedArticles(content: string): string[] {
	const featured = new Set<string>();

	const templateRegex = /\{\{(?:Card|Event|Project|Landmark|Set)\|([^}]+)\}\}/g;
	let match = templateRegex.exec(content);
	while (match !== null) {
		featured.add(match[1]);
		match = templateRegex.exec(content);
	}

	const linkRegex = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
	match = linkRegex.exec(content);
	while (match !== null) {
		if (!match[1].includes(":")) featured.add(match[1]);
		match = linkRegex.exec(content);
	}

	return Array.from(featured);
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

/** Select a random unfeatured article */
export function selectRandomUnfeaturedArticle(available: string[], featured: string[]): string {
	const normalizedFeatured = featured.map(normalizeArticleName);
	const unfeatured = available.filter((article) => !normalizedFeatured.includes(normalizeArticleName(article)));
	if (unfeatured.length === 0) throw new Error("No unfeatured articles available");

	const randomIndex = Math.floor(Math.random() * unfeatured.length);
	return unfeatured[randomIndex];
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
