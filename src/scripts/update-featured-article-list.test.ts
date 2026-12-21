import * as fs from "node:fs";
import { describe, expect, it, vi } from "vitest";

// Mock fs module
vi.mock("node:fs", () => ({
	readdirSync: vi.fn(() => []),
	existsSync: vi.fn(() => true),
	readFileSync: vi.fn(() => "mock file content"),
}));

// Mock mediawiki module
vi.mock("./lib/mediawiki.js", async (importOriginal) => {
	// biome-ignore lint/suspicious/noExplicitAny: needed for module mocking
	const actual = (await importOriginal()) as any;
	return {
		...actual,
		queryComponentType: vi.fn(async () => ["Card"]),
		getTemplateTypeForComponent: vi.fn(() => "Card"),
		getPageContent: vi.fn(async () => "mock content"),
		checkContent: vi.fn(async () => true),
	};
});

import { getTemplateTypeForComponent, queryComponentType } from "./lib/mediawiki.js";
import { addToFeaturedArticlesList, getAvailableArticles } from "./update-featured-article.js";

describe("getAvailableArticles", () => {
	it("extracts article names from .wiki files", () => {
		const mockFiles = [
			"Black_Market.wiki",
			"Village.wiki",
			"Chapel.wiki",
			"not-a-wiki-file.txt",
			"Another_Article.wiki",
		];
		vi.mocked(fs.readdirSync).mockReturnValue(mockFiles as never);

		const result = getAvailableArticles("/fake/path");
		expect(result).toContain("Black Market");
		expect(result).toContain("Village");
		expect(result).toContain("Chapel");
		expect(result).toContain("Another Article");
		expect(result).not.toContain("not-a-wiki-file.txt");
		expect(result).not.toContain("not-a-wiki-file");
	});

	it("converts underscores to spaces", () => {
		const mockFiles = ["Way_of_the_Monkey.wiki", "Sir_Michael.wiki"];
		vi.mocked(fs.readdirSync).mockReturnValue(mockFiles as never);

		const result = getAvailableArticles("/fake/path");
		expect(result).toContain("Way of the Monkey");
		expect(result).toContain("Sir Michael");
	});

	it("returns empty array when no .wiki files found", () => {
		const mockFiles = ["readme.txt", "config.json"];
		vi.mocked(fs.readdirSync).mockReturnValue(mockFiles as never);

		const result = getAvailableArticles("/fake/path");
		expect(result).toEqual([]);
	});
});

describe("addToFeaturedArticlesList", () => {
	it("adds new entry after table header", async () => {
		const currentContent = `This is a list of articles that have been '''featured''' on the main page.

== Featured Articles by date featured ==
{| class="wikitable sortable" style="text-align:center;"
! Card !! Date Featured
|-
|{{Card|Pillage}} || 2024-11-26
|-
|{{Card|Peasant}} || 2024-09-29
|}`;

		const result = await addToFeaturedArticlesList(currentContent, "Village", "2025-01-01", "Card");
		expect(result).toMatchInlineSnapshot(`
			"This is a list of articles that have been '''featured''' on the main page.

			== Featured Articles by date featured ==
			{| class="wikitable sortable" style="text-align:center;"
			! Card !! Date Featured
			|-
			|{{Card|Village}} || 2025-01-01
			|-
			|{{Card|Pillage}} || 2024-11-26
			|-
			|{{Card|Peasant}} || 2024-09-29
			|}"
		`);
	});

	it("preserves existing content structure", async () => {
		const currentContent = `Introduction text here.

== Featured Articles by date featured ==
{| class="wikitable sortable" style="text-align:center;"
! Card !! Date Featured
|-
|{{Card|Existing}} || 2024-01-01
|}

Footer text here.`;

		const result = await addToFeaturedArticlesList(currentContent, "NewCard", "2025-01-01", "Card");
		expect(result).toMatchInlineSnapshot(`
			"Introduction text here.

			== Featured Articles by date featured ==
			{| class="wikitable sortable" style="text-align:center;"
			! Card !! Date Featured
			|-
			|{{Card|NewCard}} || 2025-01-01
			|-
			|{{Card|Existing}} || 2024-01-01
			|}

			Footer text here."
		`);
	});

	it("throws error when table structure not found", async () => {
		const currentContent = "This content has no table structure.";
		await expect(() => addToFeaturedArticlesList(currentContent, "Village", "2025-01-01", "Card")).rejects.toThrow(
			"Could not find featured articles table structure",
		);
	});

	it("handles empty table correctly", async () => {
		const currentContent = `== Featured Articles by date featured ==
{| class="wikitable sortable" style="text-align:center;"
! Card !! Date Featured
|}`;

		const result = await addToFeaturedArticlesList(currentContent, "FirstCard", "2025-01-01", "Card");
		expect(result).toMatchInlineSnapshot(`
			"== Featured Articles by date featured ==
			{| class="wikitable sortable" style="text-align:center;"
			! Card !! Date Featured
			|-
			|{{Card|FirstCard}} || 2025-01-01
			|}"
		`);
	});

	it("uses correct template type for Events", async () => {
		vi.mocked(queryComponentType).mockResolvedValueOnce(["Event"]);
		vi.mocked(getTemplateTypeForComponent).mockReturnValueOnce("Event");

		const currentContent = `== Featured Articles by date featured ==
{| class="wikitable sortable" style="text-align:center;"
! Card !! Date Featured
|}`;

		const result = await addToFeaturedArticlesList(currentContent, "Pathfinding", "2025-01-01", "Event");
		expect(result).toContain("{{Event|Pathfinding}}");
	});

	it("uses correct template type for Projects", async () => {
		vi.mocked(queryComponentType).mockResolvedValueOnce(["Project"]);
		vi.mocked(getTemplateTypeForComponent).mockReturnValueOnce("Project");

		const currentContent = `== Featured Articles by date featured ==
{| class="wikitable sortable" style="text-align:center;"
! Card !! Date Featured
|}`;

		const result = await addToFeaturedArticlesList(currentContent, "Citadel", "2025-01-01", "Project");
		expect(result).toContain("{{Project|Citadel}}");
	});
});
