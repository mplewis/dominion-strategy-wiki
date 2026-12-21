import { type CardCost, parseCostString } from "./cost-parser.js";
import { type Card, CardKind, ZERO_COST_CARD } from "./sorting-types.js";

/**
 * Builds a mock card for sorting tests, deriving its cost from a cost CSS class.
 * @param {string} name - Card display name
 * @param {CardKind} kind - Card kind (defaults to a regular card)
 * @param {string} set - Two-digit set identifier (defaults to none)
 * @param {string} costClass - Cost CSS class (defaults to the zero-cost card)
 * @returns {Card} The mock card
 */
export function card(name: string, kind: CardKind = CardKind.Card, set: string = "", costClass?: string): Card {
	const cost: CardCost = costClass ? (parseCostString(costClass) ?? ZERO_COST_CARD) : ZERO_COST_CARD;
	const element = {} as Element;
	return { kind, name, set, cost, element };
}

/** Card library spanning the Base, Empires, and Rising Sun sets, used as the shared sort fixture */
export const CARD_LIBRARY = [
	// Base set
	card("Village", CardKind.Card, "01", "cost$03"),
	card("Smithy", CardKind.Card, "01", "cost$04"),
	card("Witch", CardKind.Card, "01", "cost$05"),
	card("Artisan", CardKind.Card, "01", "cost$06"),

	// Empires
	card("Catapult", CardKind.Card, "02", "cost$03"),
	card("Temple", CardKind.Card, "02", "cost$04"),
	card("Archive", CardKind.Card, "02", "cost$05"),
	card("Arena", CardKind.Landscape, "02", "cost"),
	card("Delve", CardKind.Landscape, "02", "cost$02"),
	card("Ritual", CardKind.Landscape, "02", "cost$04"),

	// Rising Sun
	card("Aristocrat", CardKind.Card, "03", "cost$03"),
	card("Alley", CardKind.Card, "03", "cost$04"),
	card("Gold Mine", CardKind.Card, "03", "cost$05"),
	card("Samurai", CardKind.Card, "03", "cost$06"),
	card("Panic", CardKind.Landscape, "03", "cost"),
	card("Amass", CardKind.Landscape, "03", "cost$02"),
	card("Sea Trade", CardKind.Landscape, "03", "cost$04"),
];
