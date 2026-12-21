import { getCardSortByCost } from "../core/options";
import { parseGalleryCards } from "./gallery-cards";
import { applyCardOrder, updateCostButtons, updateSetButton } from "./gallery-dom";
import { sortCards } from "./sort-cards";
import { type Sortable, SortBy } from "./sorting-types";

export { sortCards } from "./sort-cards";
export type { Card } from "./sorting-types";
export { CardKind, SortBy, ZERO_COST_CARD } from "./sorting-types";

/** Registry of all sortable card galleries on the page, keyed by sort ID */
const galleries: { [key: string]: Sortable } = {};

/**
 * Finds the last CSS class on an element that starts with the given prefix.
 * @param {DOMTokenList} classList - The element's class list to search
 * @param {string} prefix - Case-insensitive prefix to match
 * @returns {string} The matching class, or empty string when none match
 */
function lastClassWithPrefix(classList: DOMTokenList, prefix: string): string {
	let found = "";
	const pattern = new RegExp(`^${prefix}`, "i");
	for (let i = 0; i < classList.length; i++) {
		if (pattern.test(classList[i])) {
			found = classList[i];
		}
	}
	return found;
}

/**
 * Applies a sort toggle button selection to a gallery's sorting state.
 * @param {Sortable} gallery - The gallery to update
 * @param {string} sortby - CSS class of the clicked sort button
 * @returns {boolean} Whether the gallery state changed and needs re-sorting
 */
function applySortSelection(gallery: Sortable, sortby: string): boolean {
	if (sortby === "sortbyname") {
		if (gallery.sortby !== SortBy.Name) {
			gallery.sortby = SortBy.Name;
			return true;
		}
		return false;
	}
	if (sortby === "sortbycost") {
		if (gallery.sortby !== SortBy.Cost) {
			gallery.sortby = SortBy.Cost;
			return true;
		}
		return false;
	}
	if (sortby === "sortbyset") {
		gallery.groupsets = !gallery.groupsets;
		return true;
	}
	return false;
}

/**
 * Sorts card elements within a gallery container by card attributes, then updates
 * the DOM order and sort toggle button visibility.
 * @param {string} sortid - CSS class identifier for this sortable group
 * @returns {void}
 */
export function sortGalleries(sortid: string): void {
	const gallery = galleries[sortid];
	const scan = parseGalleryCards(gallery.startsort);
	const sortedCards = sortCards(scan.cards, gallery.sortby, gallery.groupsets);
	applyCardOrder(gallery.startsort, sortedCards);
	updateCostButtons(gallery, scan.allCardsHaveSameCost);
	updateSetButton(gallery, scan.allCardsHaveSameSet);
}

/**
 * Event handler for sort toggle buttons. Extracts sorting parameters from
 * the clicked element's CSS classes and triggers sorting for the matching gallery.
 * @param {Event} e - Click event from a sort toggle button
 * @returns {void}
 */
export function startSort(e: Event): void {
	const classList = (e.target as Element).classList;
	const sortby = lastClassWithPrefix(classList, "sortby");
	const sortid = lastClassWithPrefix(classList, "sortid");
	const changed = applySortSelection(galleries[sortid], sortby);
	if (changed) {
		sortGalleries(sortid);
	}
}

/**
 * Registers one gallery container together with its sort buttons, attaching the
 * click handlers. Containers whose sort ID is already registered are skipped.
 * @param {Element} startsortElem - The gallery container element
 * @returns {Promise<void>} Resolves when the gallery is registered
 */
async function registerGallery(startsortElem: Element): Promise<void> {
	const sortid = lastClassWithPrefix(startsortElem.classList, "sortid");
	if (galleries[sortid] != null) {
		return;
	}
	const sortByCost = await getCardSortByCost();
	const sortby = sortByCost ? SortBy.Cost : SortBy.Name;
	const sortbyname = document.querySelector(`.sortbyname.${sortid}`) as HTMLElement;
	const sortbycost = document.querySelector(`.sortbycost.${sortid}`) as HTMLElement;
	const sortbyset = document.querySelector(`.sortbyset.${sortid}`) as HTMLElement;
	const startsort = document.querySelector(`.startsort.${sortid}`) as HTMLElement;
	galleries[sortid] = { sortbyname, sortbycost, sortbyset, startsort, sortby, groupsets: false };
	sortbyname.addEventListener("click", startSort);
	sortbycost.addEventListener("click", startSort);
	sortbyset.addEventListener("click", startSort);
	sortbyset.style.cursor = "pointer";
}

/**
 * Initializes the card sorting system by finding all controls and containers
 * related to each image gallery and saving the necessary information in the
 * galleries registry. It also attaches the click handlers and triggers an
 * initial sorting based on the current cookie value.
 * @returns {Promise<void>} Resolves when all galleries are initialized and sorted
 */
export async function initSorting(): Promise<void> {
	const elems = document.querySelectorAll(".startsort");
	for (let i = 0; i < elems.length; i++) {
		await registerGallery(elems[i]);
	}
	for (const sortid in galleries) {
		sortGalleries(sortid);
	}
}

/**
 * Applies card sorting preference to all galleries.
 * @param {boolean} byCost - Sort preference: false for name, true for cost
 * @returns {void}
 */
export function applyCardSortByCost(byCost: boolean): void {
	const sortby = byCost ? SortBy.Cost : SortBy.Name;
	for (const sortid in galleries) {
		if (galleries[sortid].sortby !== sortby) {
			galleries[sortid].sortby = sortby;
			sortGalleries(sortid);
		}
	}
}
