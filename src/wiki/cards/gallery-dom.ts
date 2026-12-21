import { type Card, type Sortable, SortBy } from "./sorting-types";

/**
 * Reorders card elements within the gallery container to match the sorted card order.
 * @param {Element} container - The sortable gallery container
 * @param {Card[]} cards - Cards in their new display order
 * @returns {void}
 */
export function applyCardOrder(container: Element, cards: Card[]): void {
	for (let i = 0; i < cards.length; i++) {
		container.insertBefore(cards[i].element as Node, null);
	}
}

/**
 * Activates or deactivates a sort toggle button, styling an active button as
 * non-interactive and an inactive one as clickable.
 * @param {HTMLElement} button - The sort toggle button
 * @param {boolean} active - Whether this button reflects the current sort
 * @returns {void}
 */
function setButtonState(button: HTMLElement, active: boolean): void {
	if (active) {
		button.classList.add("switchsort-active");
		button.style.cursor = "default";
	} else {
		button.classList.remove("switchsort-active");
		button.style.cursor = "pointer";
	}
}

/**
 * Hides the name and cost sort buttons when every card shares one cost class,
 * otherwise marks the button matching the current sort as active.
 * @param {Sortable} gallery - The gallery whose buttons to update
 * @param {boolean} allCardsHaveSameCost - Whether every card in the gallery shares one cost class
 * @returns {void}
 */
export function updateCostButtons(gallery: Sortable, allCardsHaveSameCost: boolean): void {
	if (allCardsHaveSameCost) {
		gallery.sortbyname.style.display = "none";
		gallery.sortbycost.style.display = "none";
		return;
	}
	setButtonState(gallery.sortbyname, gallery.sortby === SortBy.Name);
	setButtonState(gallery.sortbycost, gallery.sortby === SortBy.Cost);
}

/**
 * Hides the set sort button when every card is from one set, otherwise marks it
 * active when cards are grouped by set.
 * @param {Sortable} gallery - The gallery whose set button to update
 * @param {boolean} allCardsHaveSameSet - Whether every card in the gallery is from the same set
 * @returns {void}
 */
export function updateSetButton(gallery: Sortable, allCardsHaveSameSet: boolean): void {
	if (allCardsHaveSameSet) {
		gallery.sortbyset.style.display = "none";
		return;
	}
	gallery.sortbyset.classList.toggle("switchsort-active", gallery.groupsets);
}
