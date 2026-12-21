import { SIZE_MAPPINGS } from "../core/config";
import { getCardBorderEnabled } from "../core/options";
import { renderTemplate } from "../core/template-render";
import borderTemplate from "../templates/card-border.html";

/**
 * Calculates the appropriate border padding size based on image width.
 * Maps specific image widths to corresponding border padding values for card styling.
 * @param {number} width - The width of the image in pixels
 * @returns {number} The padding size in pixels
 */
export function getNewSize(width: number): number {
	for (const { size, padding } of SIZE_MAPPINGS) {
		if (width <= size) return padding;
	}
	return 0;
}

/**
 * Renders the black border wrapper span placed around a card image.
 * @param {number} padding - Border padding in pixels
 * @param {string} inner - Existing HTML of the wrapped image
 * @returns {string} HTML for the border wrapper span
 */
function renderBorderWrapper(padding: number, inner: string): string {
	return renderTemplate(borderTemplate, {
		PADDING: `${padding}`,
		RADIUS: `${padding - 1}`,
		INNER: inner,
	});
}

/**
 * Gives a card image a black border of the given padding, wrapping it in a border
 * span when it does not have one yet, or resizing its existing border span.
 * @param {HTMLImageElement} elem - The card image to border
 * @param {number} padding - Border padding in pixels
 * @returns {void}
 */
function setBorderPadding(elem: HTMLImageElement, padding: number): void {
	const parent = elem.parentElement;
	if (parent?.className === "cardborderchanger") {
		parent.style.padding = `${padding}px`;
		parent.style.borderRadius = `${padding - 1}px`;
	} else {
		elem.outerHTML = renderBorderWrapper(padding, elem.outerHTML);
	}
}

/**
 * Applies or removes black borders around all card images on the page.
 * Creates a black border wrapper around eligible images or updates existing borders.
 * @param {number} bSize - Border size setting (0 = no border, >0 = show border)
 * @returns {void}
 */
export function applyBlackBorder(bSize: number): void {
	const imgs = document.querySelectorAll(".cardcost img") as NodeListOf<HTMLImageElement>;
	for (let i = 0; i < imgs.length; i++) {
		const elem = imgs[i];
		const newSize = getNewSize(elem.offsetWidth);
		if (newSize <= 0) {
			continue;
		}
		setBorderPadding(elem, bSize === 0 ? 0 : newSize);
	}
}

/**
 * Initializes black border for a specific card image when it's hovered.
 * Checks cookie setting and applies border if enabled. Used for card popup hover effects.
 * @param {Event} e - The mouse event (typically mouseover)
 * @returns {Promise<void>} Resolves when the border has been applied or skipped
 */
export async function initBlackBorder(e: Event): Promise<void> {
	const elem = (e.target as Element)?.parentElement?.parentElement?.querySelector("img") as HTMLImageElement;
	if (!elem) return;

	const enabled = await getCardBorderEnabled();
	if (!enabled) return;

	const newSize = getNewSize(elem.offsetWidth);
	if (newSize <= 0) return;

	setBorderPadding(elem, newSize);
}
