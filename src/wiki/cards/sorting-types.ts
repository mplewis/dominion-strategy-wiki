import type { CardCost } from "./cost-parser";

/** Sort method for card galleries */
export enum SortBy {
	Name = 0,
	Cost = 1,
}

/** Type of card for sorting purposes */
export enum CardKind {
	Landscape = "L",
	Card = "C",
}

/** Represents a card with its kind, name, set, DOM element, and cost information */
export type Card = {
	kind: CardKind;
	name: string;
	set: string;
	element: Element;
	cost: CardCost;
};

/** Contains all sorting controls and state for a card gallery */
export type Sortable = {
	sortbyname: HTMLElement;
	sortbycost: HTMLElement;
	sortbyset: HTMLElement;
	startsort: HTMLElement;
	sortby: SortBy;
	groupsets: boolean;
};

/** Dummy card to stand in for cards which are missing data */
export const ZERO_COST_CARD: CardCost = { coinCost: 0, debtCost: 0, hasPotion: false, modifier: null };
