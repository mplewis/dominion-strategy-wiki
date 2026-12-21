import { compareCardCosts } from "./cost-parser";
import { type Card, CardKind, SortBy, ZERO_COST_CARD } from "./sorting-types";

/**
 * Sorts an array of cards based on the specified sort method and grouping preference.
 * Landscape cards always sort after regular cards; within a kind, set grouping takes
 * precedence over cost, and name breaks remaining ties.
 * @param {Card[]} cards - Array of cards to sort
 * @param {SortBy} sortBy - Sort method (Name or Cost)
 * @param {boolean} groupSets - Whether to group cards by set
 * @returns {Card[]} New sorted array of cards
 */
export function sortCards(cards: Card[], sortBy: SortBy, groupSets: boolean): Card[] {
	const sortedCards = [...cards];
	sortedCards.sort((a, b) => {
		if (a.kind !== b.kind) {
			return a.kind === CardKind.Landscape ? 1 : -1;
		}

		if (groupSets) {
			const setComparison = a.set.localeCompare(b.set);
			if (setComparison !== 0) return setComparison;
		}

		if (sortBy === SortBy.Cost) {
			const costComparison = compareCardCosts(a.cost || ZERO_COST_CARD, b.cost || ZERO_COST_CARD);
			if (costComparison !== 0) return costComparison;
		}

		return a.name.localeCompare(b.name);
	});
	return sortedCards;
}
