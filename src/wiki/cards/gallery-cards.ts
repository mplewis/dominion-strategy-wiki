import { parseCostString } from "./cost-parser";
import { type Card, CardKind, ZERO_COST_CARD } from "./sorting-types";

/** Result of scanning a gallery container: the parsed cards plus cost and set uniformity flags */
export type GalleryCardScan = {
	cards: Card[];
	allCardsHaveSameCost: boolean;
	allCardsHaveSameSet: boolean;
};

/** Mutable state tracking whether every card shares the first card's cost and set classes */
type UniformityTracker = {
	firstCost: string | undefined;
	firstSet: string | undefined;
	allCardsHaveSameCost: boolean;
	allCardsHaveSameSet: boolean;
};

/** CSS class pattern identifying the expansion set a card belongs to (e.g. "set01") */
const SET_CLASS_PATTERN = /^set(\d\d)$/i;

/**
 * Records one CSS class against the uniformity tracker, treating the first card's
 * classes as the baseline for later comparisons.
 * @param {UniformityTracker} tracker - Uniformity state for the gallery being scanned
 * @param {string} className - The CSS class being recorded
 * @param {boolean} isFirstCard - Whether the class belongs to the gallery's first card
 * @returns {string | undefined} The set number if the class is a set class, otherwise undefined
 */
function trackClass(tracker: UniformityTracker, className: string, isFirstCard: boolean): string | undefined {
	if (parseCostString(className) !== null) {
		if (isFirstCard) {
			tracker.firstCost = className;
		} else if (className !== tracker.firstCost) {
			tracker.allCardsHaveSameCost = false;
		}
	}
	const foundSet = className.match(SET_CLASS_PATTERN);
	if (!foundSet) {
		return undefined;
	}
	if (isFirstCard) {
		tracker.firstSet = className;
	} else if (className !== tracker.firstSet) {
		tracker.allCardsHaveSameSet = false;
	}
	return foundSet[1];
}

/**
 * Parses one card element into a Card, recording its classes against the uniformity tracker.
 * The card's name comes from the title of its first link, and its set from the last
 * set-class found among its classes.
 * @param {Element} elem - The card element to parse
 * @param {boolean} isFirstCard - Whether this is the gallery's first card
 * @param {UniformityTracker} tracker - Uniformity state for the gallery being scanned
 * @returns {Card} The parsed card
 */
function parseCardFromElement(elem: Element, isFirstCard: boolean, tracker: UniformityTracker): Card {
	const name = elem.querySelector("a")?.title || "";
	const classList = Array.from(elem.classList);
	const kind = classList.includes("landscape") ? CardKind.Landscape : CardKind.Card;
	const cost = parseCostString(...classList) || ZERO_COST_CARD;
	let cardSet = "";
	for (const className of classList) {
		const setNumber = trackClass(tracker, className, isFirstCard);
		if (setNumber !== undefined) {
			cardSet = setNumber;
		}
	}
	return { kind, name, set: cardSet, element: elem, cost };
}

/**
 * Scans a gallery container for card elements, returning the parsed cards and whether
 * all cards share a single cost class or a single set class. Those flags decide which
 * sort buttons stay visible for the gallery.
 * @param {Element} container - The sortable gallery container
 * @returns {GalleryCardScan} Parsed cards plus cost and set uniformity flags
 */
export function parseGalleryCards(container: Element): GalleryCardScan {
	const tracker: UniformityTracker = {
		firstCost: undefined,
		firstSet: undefined,
		allCardsHaveSameCost: true,
		allCardsHaveSameSet: true,
	};
	const cards: Card[] = [];
	const elems = container.querySelectorAll(".cardcost");
	for (let i = 0; i < elems.length; i++) {
		cards.push(parseCardFromElement(elems[i], i === 0, tracker));
	}
	return {
		cards,
		allCardsHaveSameCost: tracker.allCardsHaveSameCost,
		allCardsHaveSameSet: tracker.allCardsHaveSameSet,
	};
}
