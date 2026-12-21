import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	normalizeArticleName,
	parseListOfFeaturedArticles,
	selectRandomUnfeaturedArticle,
} from "./update-featured-article.js";

describe("parseListOfFeaturedArticles", () => {
	it("extracts card names from {{Card|Name}} templates", () => {
		const content = `
		{| class="wikitable sortable" style="text-align:center;"
		! Card !! Date Featured
		|-
		|{{Card|Pillage}} || 2024-11-26
		|-
		|{{Card|Peasant}} || 2024-09-29
		|-
		|{{Card|Prince}} || 2022-04-25
		|}
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).toContain("Pillage");
		expect(result).toContain("Peasant");
		expect(result).toContain("Prince");
	});

	it("extracts event names from {{Event|Name}} templates", () => {
		const content = `
		|-
		|{{Event|Pathfinding}} || 2021-09-19
		|-
		|{{Event|Triumph}} || 2021-08-14
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).toContain("Pathfinding");
		expect(result).toContain("Triumph");
	});

	it("extracts project names from {{Project|Name}} templates", () => {
		const content = `
		|-
		|{{Project|Innovation}} || 2021-10-17
		|-
		|{{Project|Citadel}} || 2021-08-09
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).toContain("Innovation");
		expect(result).toContain("Citadel");
	});

	it("extracts landmark names from {{Landmark|Name}} templates", () => {
		const content = `
		|-
		|{{Landmark|Battlefield}} || 2021-10-04
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).toContain("Battlefield");
	});

	it("extracts set names from {{Set|Name}} templates", () => {
		const content = `
		|-
		|{{Set|Renaissance}} || 2019-02-01
		|-
		|{{Set|Nocturne}} || 2018-07-07
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).toContain("Renaissance");
		expect(result).toContain("Nocturne");
	});

	it("extracts plain links like [[Dominion Online]]", () => {
		const content = `
		|-
		|[[Dominion Online]] || 2015-10-15
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).toContain("Dominion Online");
	});

	it("ignores links with colons (namespace links)", () => {
		const content = `
		|-
		|[[File:SomeImage.jpg]] || 2021-01-01
		|-
		|[[Category:SomeCategory]] || 2021-01-01
		|-
		|{{Card|ValidCard}} || 2021-01-01
		`;

		const result = parseListOfFeaturedArticles(content);
		expect(result).not.toContain("File:SomeImage.jpg");
		expect(result).not.toContain("Category:SomeCategory");
		expect(result).toContain("ValidCard");
	});

	it("deduplicates when same article appears multiple times", () => {
		const content = `
		|-
		|{{Card|Prince}} || 2022-04-25
		|-
		|{{Card|Prince}} || 2016-05-12
		|-
		|[[Prince]] || 2015-01-01
		`;

		const result = parseListOfFeaturedArticles(content);
		const princeCount = result.filter((name) => name === "Prince").length;
		expect(princeCount).toBe(1);
	});

	it("returns empty array for content with no featured articles", () => {
		const content = "This is just some random text with no templates.";
		const result = parseListOfFeaturedArticles(content);
		expect(result).toEqual([]);
	});
});

describe("normalizeArticleName", () => {
	it("removes all non-alphanumeric characters", () => {
		expect(normalizeArticleName("Black_Market")).toBe("blackmarket");
		expect(normalizeArticleName("Way of the Monkey")).toBe("wayofthemonkey");
		expect(normalizeArticleName("Village")).toBe("village");
		expect(normalizeArticleName("CHAPEL")).toBe("chapel");
		expect(normalizeArticleName("  Village  ")).toBe("village");
		expect(normalizeArticleName("\tChapel\n")).toBe("chapel");
		expect(normalizeArticleName("Sir-Michael's")).toBe("sirmichaels");
		expect(normalizeArticleName("Sir_Michael")).toBe("sirmichael");
		expect(normalizeArticleName("Dame Anna")).toBe("dameanna");
	});
});

describe("selectRandomUnfeaturedArticle", () => {
	const originalRandom = Math.random;

	beforeEach(() => {
		Math.random = vi.fn(() => 0);
	});

	afterEach(() => {
		Math.random = originalRandom;
	});

	it("selects from unfeatured articles only", () => {
		const available = ["Village", "Chapel", "Black Market", "Witch"];
		const featured = ["village", "chapel"];

		const result = selectRandomUnfeaturedArticle(available, featured);
		expect(["Black Market", "Witch"]).toContain(result);
	});

	it("is case insensitive when comparing featured articles", () => {
		const available = ["Village", "Chapel"];
		const featured = ["VILLAGE", "chapel"];

		const result = () => selectRandomUnfeaturedArticle(available, featured);
		expect(result).toThrow("No unfeatured articles available");
	});

	it("handles different formats in comparison", () => {
		const available = ["Black Market", "Way of the Monkey"];
		const featured = ["Black_Market"];

		const result = selectRandomUnfeaturedArticle(available, featured);
		expect(result).toBe("Way of the Monkey");
	});

	it("throws error when no unfeatured articles available", () => {
		const available = ["Village", "Chapel"];
		const featured = ["Village", "Chapel"];

		const result = () => selectRandomUnfeaturedArticle(available, featured);
		expect(result).toThrow("No unfeatured articles available");
	});
});
