import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeArticleName, selectNextFeaturedArticle } from "./update-featured-article.js";

/** Build dated entries like Article 00 (oldest) through Article NN (newest) */
function datedArticles(count: number): { available: string[]; lastFeatured: Map<string, string> } {
	const available: string[] = [];
	const lastFeatured = new Map<string, string>();
	for (let index = 0; index < count; index++) {
		const name = `Article ${String(index).padStart(2, "0")}`;
		available.push(name);
		lastFeatured.set(normalizeArticleName(name), `2000-01-${String(index + 1).padStart(2, "0")}`);
	}
	return { available, lastFeatured };
}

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

describe("selectNextFeaturedArticle", () => {
	const originalRandom = Math.random;

	beforeEach(() => {
		Math.random = vi.fn(() => 0);
	});

	afterEach(() => {
		Math.random = originalRandom;
	});

	it("picks only among never-featured articles while any remain", () => {
		const available = ["Village", "Chapel", "Black Market", "Witch"];
		const lastFeatured = new Map([
			["village", "2020-01-01"],
			["chapel", "2021-01-01"],
		]);

		for (const roll of [0, 0.99]) {
			Math.random = vi.fn(() => roll);
			const result = selectNextFeaturedArticle(available, lastFeatured);
			expect(["Black Market", "Witch"]).toContain(result);
		}
	});

	it("picks from the oldest quarter of a dated pool", () => {
		const { available, lastFeatured } = datedArticles(20);
		const oldestQuarter = available.slice(0, 5);

		for (const roll of [0, 0.5, 0.99]) {
			Math.random = vi.fn(() => roll);
			const result = selectNextFeaturedArticle(available, lastFeatured);
			expect(oldestQuarter).toContain(result);
		}
	});

	it("never picks the newest articles in a small pool floored at four", () => {
		const { available, lastFeatured } = datedArticles(6);
		const oldestFour = available.slice(0, 4);

		for (const roll of [0, 0.5, 0.99]) {
			Math.random = vi.fn(() => roll);
			const result = selectNextFeaturedArticle(available, lastFeatured);
			expect(oldestFour).toContain(result);
		}
	});

	it("weights ranks so the oldest is about twice as likely as the pool median", () => {
		const { available, lastFeatured } = datedArticles(5);
		const pickAt = (roll: number) => {
			Math.random = vi.fn(() => roll);
			return selectNextFeaturedArticle(available, lastFeatured);
		};

		expect(pickAt(0.39)).toBe("Article 00");
		expect(pickAt(0.4)).toBe("Article 01");
		expect(pickAt(0.69)).toBe("Article 01");
		expect(pickAt(0.7)).toBe("Article 02");
		expect(pickAt(0.99)).toBe("Article 03");
	});

	it("keeps tied-oldest articles at the top ranks", () => {
		const available = ["Xavier", "Yorick", "Zelda", "Wanda"];
		const lastFeatured = new Map([
			["xavier", "2020-01-01"],
			["yorick", "2020-01-01"],
			["zelda", "2021-01-01"],
			["wanda", "2022-01-01"],
		]);

		Math.random = vi.fn(() => 0);
		expect(["Xavier", "Yorick"]).toContain(selectNextFeaturedArticle(available, lastFeatured));
		Math.random = vi.fn(() => 0.5);
		expect(["Xavier", "Yorick"]).toContain(selectNextFeaturedArticle(available, lastFeatured));
		Math.random = vi.fn(() => 0.99);
		expect(selectNextFeaturedArticle(available, lastFeatured)).toBe("Zelda");
	});

	it("throws error when no articles are available", () => {
		const result = () => selectNextFeaturedArticle([], new Map());
		expect(result).toThrow("No available articles found");
	});
});
