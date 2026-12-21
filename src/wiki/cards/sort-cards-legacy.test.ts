import { describe, expect, it } from "vitest";
import { CardKind, SortBy, sortCards } from "./sorting.js";
import { card } from "./sorting-fixtures.js";

describe("sortCards (legacy tests)", () => {
	describe("when sorting by name", () => {
		it("sorts landscapes after cards", () => {
			const cards = [
				card("Way of the Butterfly", CardKind.Landscape),
				card("Artisan", CardKind.Card),
				card("Druid's Blessing", CardKind.Landscape),
				card("Chapel", CardKind.Card),
			];

			const sorted = sortCards(cards, SortBy.Name, false);
			expect(sorted.map((c) => c.name)).toEqual(["Artisan", "Chapel", "Druid's Blessing", "Way of the Butterfly"]);
		});
	});

	describe("when sorting by cost", () => {
		it("sorts cards by cost then name", () => {
			const cards = [
				card("Witch", CardKind.Card, "01", "cost$05"),
				card("Adventurer", CardKind.Card, "01", "cost$06"),
				card("Bridge", CardKind.Card, "01", "cost$04"),
				card("Bandit", CardKind.Card, "01", "cost$05"),
			];

			const sorted = sortCards(cards, SortBy.Cost, false);
			expect(sorted.map((c) => c.name)).toEqual(["Bridge", "Bandit", "Witch", "Adventurer"]);
		});

		it("sorts landscape cards after portrait cards", () => {
			const cards = [
				card("Landscape", CardKind.Landscape, "01", "cost$04"),
				card("Portrait", CardKind.Card, "01", "cost$04"),
			];

			const sorted = sortCards(cards, SortBy.Cost, false);
			expect(sorted.map((c) => c.name)).toEqual(["Portrait", "Landscape"]);
		});

		it("sorts landscapes after cards with mixed card types", () => {
			const cards = [
				card("Expensive Landscape", CardKind.Landscape, "01", "cost$06"),
				card("Cheap Card", CardKind.Card, "01", "cost$02"),
				card("Medium Landscape", CardKind.Landscape, "01", "cost$04"),
				card("Expensive Card", CardKind.Card, "01", "cost$06"),
			];

			const sorted = sortCards(cards, SortBy.Cost, false);
			expect(sorted.map((c) => c.name)).toEqual([
				"Cheap Card",
				"Expensive Card",
				"Medium Landscape",
				"Expensive Landscape",
			]);
		});

		it("handles cards with null costs", () => {
			const cards = [card("NoCost", CardKind.Card), card("WithCost", CardKind.Card, "01", "cost$03")];

			const sorted = sortCards(cards, SortBy.Cost, false);
			expect(sorted.map((c) => c.name)).toEqual(["NoCost", "WithCost"]);
		});

		it("groups by set when groupSets is true", () => {
			const cards = [
				card("Masquerade", CardKind.Card, "02", "cost$03"),
				card("Artisan", CardKind.Card, "01", "cost$06"),
				card("Bridge", CardKind.Card, "02", "cost$04"),
			];

			const sorted = sortCards(cards, SortBy.Cost, true);
			expect(sorted.map((c) => c.name)).toEqual(["Artisan", "Masquerade", "Bridge"]);
		});

		it("ignores set grouping when groupSets is false", () => {
			const cards = [
				card("Shanty Town", CardKind.Card, "02", "cost$03"),
				card("Bureaucrat", CardKind.Card, "01", "cost$04"),
				card("Duke", CardKind.Card, "02", "cost$05"),
			];

			const sorted = sortCards(cards, SortBy.Cost, false);
			expect(sorted.map((c) => c.name)).toEqual(["Shanty Town", "Bureaucrat", "Duke"]);
		});

		it("maintains landscape after card ordering when grouping by set", () => {
			const cards = [
				card("Set1 Card", CardKind.Card, "01", "cost$03"),
				card("Set2 Card", CardKind.Card, "02", "cost$03"),
				card("Set1 Landscape", CardKind.Landscape, "01", "cost$03"),
				card("Set2 Landscape", CardKind.Landscape, "02", "cost$03"),
			];

			const sorted = sortCards(cards, SortBy.Cost, true);
			expect(sorted.map((c) => c.name)).toEqual(["Set1 Card", "Set2 Card", "Set1 Landscape", "Set2 Landscape"]);
		});
	});
});
