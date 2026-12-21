import { describe, expect, it } from "vitest";
import { parseLastFeaturedDates } from "./update-featured-article.js";

describe("parseLastFeaturedDates", () => {
	it("records the latest date for an article across multiple rows", () => {
		const content = `
		|-
		|{{Card|Prince}} || 2022-04-25
		|-
		|{{Card|Prince}} || 2016-05-12
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.get("prince")).toBe("2022-04-25");
	});

	it("records dates from plain link rows", () => {
		const content = `
		|-
		|[[Dominion Online]] || 2015-10-15
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.get("dominiononline")).toBe("2015-10-15");
	});

	it("merges name variants under one normalized key", () => {
		const content = `
		|-
		|{{Card|Black Market}} || 2016-05-12
		|-
		|{{Card|Black_Market}} || 2024-11-26
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.get("blackmarket")).toBe("2024-11-26");
	});

	it("ignores namespace links", () => {
		const content = `
		|-
		|[[File:SomeImage.jpg]] || 2021-01-01
		|-
		|{{Card|ValidCard}} || 2021-01-02
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.has("filesomeimagejpg")).toBe(false);
		expect(result.get("validcard")).toBe("2021-01-02");
	});

	it("ignores rows without a parseable date", () => {
		const content = `
		|-
		|{{Card|Prince}} || featured at some point
		|-
		|{{Card|Peasant}} || 2024-09-29
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.has("prince")).toBe(false);
		expect(result.get("peasant")).toBe("2024-09-29");
	});

	it("normalizes slashed single-digit dates to dashed ISO form", () => {
		const content = `
		|-
		|{{Event|Pathfinding}} || 2021/9/5
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.get("pathfinding")).toBe("2021-09-05");
	});

	it("covers every component template type", () => {
		const content = `
		|-
		|{{Card|Pillage}} || 2024-11-26
		|-
		|{{Event|Triumph}} || 2021-08-14
		|-
		|{{Project|Citadel}} || 2021-08-09
		|-
		|{{Landmark|Battlefield}} || 2021-10-04
		|-
		|{{Set|Renaissance}} || 2019-02-01
		`.trim();

		const result = parseLastFeaturedDates(content);
		expect(result.get("pillage")).toBe("2024-11-26");
		expect(result.get("triumph")).toBe("2021-08-14");
		expect(result.get("citadel")).toBe("2021-08-09");
		expect(result.get("battlefield")).toBe("2021-10-04");
		expect(result.get("renaissance")).toBe("2019-02-01");
	});

	it("returns an empty map for content with no dated rows", () => {
		const result = parseLastFeaturedDates("This is just some random text with no templates.");
		expect(result.size).toBe(0);
	});
});
