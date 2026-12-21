import { describe, expect, it } from "vitest";
import { SortBy, sortCards } from "./sorting.js";
import { CARD_LIBRARY } from "./sorting-fixtures.js";

/** Expected card order when sets are not grouped and sorting by name */
const UNGROUPED_BY_NAME_ORDER = [
	"Alley",
	"Archive",
	"Aristocrat",
	"Artisan",
	"Catapult",
	"Gold Mine",
	"Samurai",
	"Smithy",
	"Temple",
	"Village",
	"Witch",
	"Amass",
	"Arena",
	"Delve",
	"Panic",
	"Ritual",
	"Sea Trade",
];

/** Expected card order when sets are not grouped and sorting by cost */
const UNGROUPED_BY_COST_ORDER = [
	"Aristocrat",
	"Catapult",
	"Village",
	"Alley",
	"Smithy",
	"Temple",
	"Archive",
	"Gold Mine",
	"Witch",
	"Artisan",
	"Samurai",
	"Arena",
	"Panic",
	"Amass",
	"Delve",
	"Ritual",
	"Sea Trade",
];

/** Expected card order when grouping by set and sorting by name */
const GROUPED_BY_NAME_ORDER = [
	"Artisan",
	"Smithy",
	"Village",
	"Witch",
	"Archive",
	"Catapult",
	"Temple",
	"Alley",
	"Aristocrat",
	"Gold Mine",
	"Samurai",
	"Arena",
	"Delve",
	"Ritual",
	"Amass",
	"Panic",
	"Sea Trade",
];

/** Expected card order when grouping by set and sorting by cost */
const GROUPED_BY_COST_ORDER = [
	"Village",
	"Smithy",
	"Witch",
	"Artisan",
	"Catapult",
	"Temple",
	"Archive",
	"Aristocrat",
	"Alley",
	"Gold Mine",
	"Samurai",
	"Arena",
	"Delve",
	"Ritual",
	"Panic",
	"Amass",
	"Sea Trade",
];

describe("sortCards", () => {
	describe("when not sorting by set", () => {
		const bySet = false;

		describe("when sorting by name", () => {
			it("sorts cards as expected", () => {
				const sorted = sortCards(CARD_LIBRARY, SortBy.Name, bySet);
				expect(sorted.map((c) => c.name)).toEqual(UNGROUPED_BY_NAME_ORDER);
			});
		});

		describe("when sorting by cost", () => {
			it("sorts cards as expected", () => {
				const sorted = sortCards(CARD_LIBRARY, SortBy.Cost, bySet);
				expect(sorted.map((c) => c.name)).toEqual(UNGROUPED_BY_COST_ORDER);
			});
		});
	});

	describe("when sorting by set", () => {
		const bySet = true;

		describe("when sorting by name", () => {
			it("sorts cards as expected", () => {
				const sorted = sortCards(CARD_LIBRARY, SortBy.Name, bySet);
				expect(sorted.map((c) => c.name)).toEqual(GROUPED_BY_NAME_ORDER);
			});
		});

		describe("when sorting by cost", () => {
			it("sorts cards as expected", () => {
				const sorted = sortCards(CARD_LIBRARY, SortBy.Cost, bySet);
				expect(sorted.map((c) => c.name)).toEqual(GROUPED_BY_COST_ORDER);
			});
		});
	});
});
