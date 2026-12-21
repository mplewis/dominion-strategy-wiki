import { dominionStrategyStyleSheet } from "../core/stylesheets";

/**
 * Controls visibility of card hover images within collapsible navboxes by
 * managing the document's adopted stylesheets. Showing images removes every
 * adopted stylesheet; hiding them adopts the navbox image stylesheet.
 * @param {boolean} show - true to show images, false to hide them
 * @returns {void}
 */
export function applyNavboxImages(show: boolean): void {
	if (show) {
		while (document.adoptedStyleSheets.pop()) {}
	} else if (dominionStrategyStyleSheet) {
		document.adoptedStyleSheets.push(dominionStrategyStyleSheet);
	}
}
